import { useReducer, useRef, useEffect } from 'react';

function buildInitialState(initialTrip) {
  return {
    startKm:
      initialTrip?.kilometrageDepart !== undefined && initialTrip?.kilometrageDepart !== null
        ? String(initialTrip.kilometrageDepart)
        : '',
    endKm:
      initialTrip?.kilometrageArrivee !== undefined && initialTrip?.kilometrageArrivee !== null
        ? String(initialTrip.kilometrageArrivee)
        : '',
    fuelLitres:
      initialTrip?.volumeGasoil !== undefined && initialTrip?.volumeGasoil !== null
        ? String(initialTrip.volumeGasoil)
        : '',
    note: initialTrip?.remarques || '',
    fieldErrors: {},
    formError: null,
    isDirty: false,
  };
}

export function missionReportReducer(state, action) {
  switch (action.type) {
    case 'FIELD_CHANGED': {
      const nextErrors = { ...state.fieldErrors };
      delete nextErrors[action.field];
      return {
        ...state,
        [action.field]: action.value,
        fieldErrors: nextErrors,
        formError: null,
        isDirty: true,
      };
    }
    case 'VALIDATION_FAILED':
      return {
        ...state,
        fieldErrors: action.fieldErrors || {},
        formError: action.formError || 'Veuillez corriger les champs invalides.',
      };
    case 'SERVER_FIELD_ERRORS':
      return {
        ...state,
        fieldErrors: { ...state.fieldErrors, ...(action.fieldErrors || {}) },
        formError: action.formError || 'Refus serveur lors de la cloture.',
      };
    case 'RESET_FROM_SERVER':
      return buildInitialState(action.trip);
    default:
      return state;
  }
}

export function validateMissionReport(state) {
  const errors = {};
  const start = Number(state.startKm);
  const end = Number(state.endKm);
  const fuel = Number(state.fuelLitres);

  if (state.startKm === '' || Number.isNaN(start) || start < 0) {
    errors.startKm = 'Le kilometrage depart doit etre un nombre positif ou nul.';
  }
  if (state.endKm === '' || Number.isNaN(end) || end < 0) {
    errors.endKm = 'Le kilometrage arrivee doit etre un nombre positif.';
  } else if (!errors.startKm && end <= start) {
    errors.endKm = "Le kilometrage d'arrivee doit etre strictement superieur au depart.";
  }
  if (state.fuelLitres === '' || Number.isNaN(fuel) || fuel < 0) {
    errors.fuelLitres = 'Le volume de gasoil doit etre un nombre positif ou nul.';
  }

  return errors;
}

export default function MissionReportForm({ initialTrip, onSubmitReport, isPending, serverError }) {
  const [state, dispatch] = useReducer(missionReportReducer, initialTrip, buildInitialState);

  const startKmRef = useRef(null);
  const endKmRef = useRef(null);
  const fuelLitresRef = useRef(null);
  const noteRef = useRef(null);

  const focusFirstInvalid = (errors) => {
    const orderedRefs = [
      ['startKm', startKmRef],
      ['endKm', endKmRef],
      ['fuelLitres', fuelLitresRef],
      ['note', noteRef],
    ];
    for (const [key, ref] of orderedRefs) {
      if (errors[key] && ref.current) {
        ref.current.focus();
        break;
      }
    }
  };

  // Preserve in-progress edits during background refetch of the same trip
  useEffect(() => {
    if (!state.isDirty && initialTrip) {
      dispatch({ type: 'RESET_FROM_SERVER', trip: initialTrip });
    }
  }, [initialTrip, state.isDirty]);

  useEffect(() => {
    if (serverError) {
      const srvFieldErrors = serverError.fieldErrors || {};
      dispatch({
        type: 'SERVER_FIELD_ERRORS',
        fieldErrors: srvFieldErrors,
        formError: serverError.message,
      });
      if (Object.keys(srvFieldErrors).length > 0) {
        focusFirstInvalid(srvFieldErrors);
      }
    }
  }, [serverError]);

  const handleFieldChange = (field) => (e) => {
    dispatch({ type: 'FIELD_CHANGED', field, value: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validateMissionReport(state);
    if (Object.keys(errors).length > 0) {
      dispatch({ type: 'VALIDATION_FAILED', fieldErrors: errors });
      focusFirstInvalid(errors);
      return;
    }

    try {
      const confirmed = await onSubmitReport({
        kilometrageDepart: Number(state.startKm),
        kilometrageArrivee: Number(state.endKm),
        volumeGasoil: Number(state.fuelLitres),
        remarques: state.note.trim(),
      });
      if (confirmed) {
        dispatch({ type: 'RESET_FROM_SERVER', trip: confirmed });
      }
    } catch {
      // Errors are handled via serverError prop and draft is preserved
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="mission-report-form">
      <div className="form-header-row">
        <h4>Releve de Fin de Mission</h4>
        <span className="hint-text">Unites : km et litres (L)</span>
      </div>

      {state.formError && (
        <p className="error-text" role="alert">
          {state.formError}
        </p>
      )}

      <div className="form-row-2">
        <div className="form-group">
          <label htmlFor="report-start-km">Kilometrage depart (km)</label>
          <input
            ref={startKmRef}
            id="report-start-km"
            name="startKm"
            type="number"
            min="0"
            value={state.startKm}
            onChange={handleFieldChange('startKm')}
            aria-invalid={Boolean(state.fieldErrors.startKm)}
            aria-describedby={state.fieldErrors.startKm ? 'err-startKm' : undefined}
          />
          {state.fieldErrors.startKm && (
            <span id="err-startKm" className="field-error" role="alert">
              {state.fieldErrors.startKm}
            </span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="report-end-km">Kilometrage arrivee (km)</label>
          <input
            ref={endKmRef}
            id="report-end-km"
            name="endKm"
            type="number"
            min="0"
            value={state.endKm}
            onChange={handleFieldChange('endKm')}
            aria-invalid={Boolean(state.fieldErrors.endKm)}
            aria-describedby={state.fieldErrors.endKm ? 'err-endKm' : undefined}
          />
          {state.fieldErrors.endKm && (
            <span id="err-endKm" className="field-error" role="alert">
              {state.fieldErrors.endKm}
            </span>
          )}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="report-fuel">Volume gasoil consomme (L)</label>
        <input
          ref={fuelLitresRef}
          id="report-fuel"
          name="fuelLitres"
          type="number"
          step="0.1"
          min="0"
          value={state.fuelLitres}
          onChange={handleFieldChange('fuelLitres')}
          aria-invalid={Boolean(state.fieldErrors.fuelLitres)}
          aria-describedby={state.fieldErrors.fuelLitres ? 'err-fuelLitres' : undefined}
        />
        {state.fieldErrors.fuelLitres && (
          <span id="err-fuelLitres" className="field-error" role="alert">
            {state.fieldErrors.fuelLitres}
          </span>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="report-note">Remarques terrain (optionnel)</label>
        <textarea
          ref={noteRef}
          id="report-note"
          name="note"
          rows="3"
          placeholder="Incident route, attente quai, etat vehicule..."
          value={state.note}
          onChange={handleFieldChange('note')}
          aria-invalid={Boolean(state.fieldErrors.note)}
          aria-describedby={state.fieldErrors.note ? 'err-note' : undefined}
        />
        {state.fieldErrors.note && (
          <span id="err-note" className="field-error" role="alert">
            {state.fieldErrors.note}
          </span>
        )}
      </div>

      <button type="submit" disabled={isPending} className="btn-success">
        {isPending ? 'Enregistrement en cours...' : 'Valider et Cloturer la Mission'}
      </button>
    </form>
  );
}
