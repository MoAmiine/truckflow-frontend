import { describe, it, expect, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, delay } from 'msw';
import { server } from './setup';
import { renderApp } from './renderWithProviders';

const BASE = 'http://localhost:5001';

const adminSession = {
  id: 'admin-1',
  nom: 'Admin',
  prenom: 'Sara',
  email: 'admin@truckflow.ma',
  role: 'admin',
  accessToken: 'jwt-admin',
};

const driverSessionA = {
  id: 'driver-a',
  nom: 'Alami',
  prenom: 'Karim',
  email: 'karim@truckflow.ma',
  role: 'chauffeur',
  accessToken: 'jwt-driver-a',
};

const driverSessionB = {
  id: 'driver-b',
  nom: 'Bennani',
  prenom: 'Youssef',
  email: 'youssef@truckflow.ma',
  role: 'chauffeur',
  accessToken: 'jwt-driver-b',
};

describe('TruckFlow Integration Suite (MSW)', () => {
  it('1. Releve invalide: focus sur arrivee, message aria-describedby et aucune mutation HTTP', async () => {
    const user = userEvent.setup();
    let patchCalled = false;

    server.use(
      http.get(`${BASE}/api/v1/trajets/trip-1`, () =>
        HttpResponse.json({
          status: 'success',
          data: {
            _id: 'trip-1',
            siteDepart: 'Casablanca',
            siteArrivee: 'Tanger',
            statut: 'en_cours',
          },
        })
      ),
      http.patch(`${BASE}/api/v1/trajets/trip-1/cloturer`, () => {
        patchCalled = true;
        return HttpResponse.json({ status: 'success' });
      })
    );

    renderApp({
      initialEntries: ['/chauffeur/trajets/trip-1'],
      initialSession: driverSessionA,
    });

    const startInput = await screen.findByLabelText(/Kilometrage depart/i);
    const endInput = screen.getByLabelText(/Kilometrage arrivee/i);
    const fuelInput = screen.getByLabelText(/Volume gasoil/i);

    await user.type(startInput, '1200');
    await user.type(endInput, '1100');
    await user.type(fuelInput, '45');
    await user.click(screen.getByRole('button', { name: /Valider et Cloturer/i }));

    expect(patchCalled).toBe(false);
    expect(endInput).toHaveAttribute('aria-invalid', 'true');
    expect(document.activeElement).toBe(endInput);
    expect(screen.getByText(/strictement superieur au depart/i)).toBeInTheDocument();
  });

  it('2. Releve refuse puis confirme: conserve le brouillon sur refus et affiche la confirmation API', async () => {
    const user = userEvent.setup();
    let attempt = 0;

    server.use(
      http.get(`${BASE}/api/v1/trajets/trip-2`, () => {
        if (attempt >= 2) {
          return HttpResponse.json({
            status: 'success',
            data: {
              _id: 'trip-2',
              siteDepart: 'Rabat',
              siteArrivee: 'Agadir',
              statut: 'termine',
              kilometrageDepart: 1000,
              kilometrageArrivee: 1550,
              volumeGasoil: 120,
            },
          });
        }
        return HttpResponse.json({
          status: 'success',
          data: {
            _id: 'trip-2',
            siteDepart: 'Rabat',
            siteArrivee: 'Agadir',
            statut: 'en_cours',
          },
        });
      }),
      http.patch(`${BASE}/api/v1/trajets/trip-2/cloturer`, () => {
        attempt += 1;
        if (attempt === 1) {
          return HttpResponse.json(
            { message: 'Releve rejete par controle metier' },
            { status: 400 }
          );
        }
        return HttpResponse.json({
          status: 'success',
          data: {
            _id: 'trip-2',
            siteDepart: 'Rabat',
            siteArrivee: 'Agadir',
            statut: 'termine',
            kilometrageDepart: 1000,
            kilometrageArrivee: 1550,
            volumeGasoil: 120,
          },
        });
      })
    );

    renderApp({
      initialEntries: ['/chauffeur/trajets/trip-2'],
      initialSession: driverSessionA,
    });

    const startInput = await screen.findByLabelText(/Kilometrage depart/i);
    const endInput = screen.getByLabelText(/Kilometrage arrivee/i);
    const fuelInput = screen.getByLabelText(/Volume gasoil/i);

    await user.type(startInput, '1000');
    await user.type(endInput, '1550');
    await user.type(fuelInput, '120');
    await user.click(screen.getByRole('button', { name: /Valider et Cloturer/i }));

    expect(await screen.findByText(/Releve rejete par controle metier/i)).toBeInTheDocument();
    expect(endInput).toHaveValue(1550);

    await user.click(screen.getByRole('button', { name: /Valider et Cloturer/i }));
    expect(await screen.findByText(/Mission cloturee et confirmee/i)).toBeInTheDocument();
    expect(screen.getByText(/^550 km$/)).toBeInTheDocument();
  });

  it('3. Ordre de mission PDF: demande un lien ephemere et permet de le redemander', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    let urlCalls = 0;

    server.use(
      http.get(`${BASE}/api/v1/trajets/trip-3`, () =>
        HttpResponse.json({
          status: 'success',
          data: {
            _id: 'trip-3',
            siteDepart: 'Fes',
            siteArrivee: 'Oujda',
            statut: 'a_faire',
          },
        })
      ),
      http.get(`${BASE}/api/v2/trips/trip-3/mission-order-url`, () => {
        urlCalls += 1;
        return HttpResponse.json({
          status: 'success',
          data: {
            url: `https://minio.local/order-${urlCalls}.pdf?sig=abc`,
            expiresInMinutes: 15,
          },
        });
      })
    );

    renderApp({
      initialEntries: ['/chauffeur/trajets/trip-3'],
      initialSession: driverSessionA,
    });

    const pdfBtn = await screen.findByRole('button', { name: /Ouvrir Ordre de Mission/i });
    await user.click(pdfBtn);

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledWith(
        'https://minio.local/order-1.pdf?sig=abc',
        '_blank',
        'noopener,noreferrer'
      );
    });

    const retryPdfBtn = screen.getByRole('button', { name: /Redemander le lien PDF/i });
    await user.click(retryPdfBtn);

    await waitFor(() => {
      expect(openSpy).toHaveBeenCalledWith(
        'https://minio.local/order-2.pdf?sig=abc',
        '_blank',
        'noopener,noreferrer'
      );
    });

    openSpy.mockRestore();
  });

  it('4. Droit insuffisant 403: affiche le refus sans exposer de donnees privees', async () => {
    server.use(
      http.get(`${BASE}/api/v1/trajets/other-trip`, () =>
        HttpResponse.json({ message: 'Acces non autorise a ce trajet' }, { status: 403 })
      )
    );

    renderApp({
      initialEntries: ['/chauffeur/trajets/other-trip'],
      initialSession: driverSessionA,
    });

    expect(await screen.findByText(/Acces non autorise a ce trajet/i)).toBeInTheDocument();
    expect(screen.queryByText(/Ressources Assignees/i)).not.toBeInTheDocument();
  });

  it('5. Isolation de cache entre comptes: donnees du compte A invisibles apres connexion compte B meme si reponse A tardive', async () => {
    const user = userEvent.setup();

    server.use(
      http.get(`${BASE}/api/v1/trajets/mes-trajets`, async ({ request }) => {
        const auth = request.headers.get('Authorization');
        if (auth === 'Bearer jwt-driver-a') {
          await delay(80);
          return HttpResponse.json({
            status: 'success',
            data: [
              {
                _id: 'secret-a',
                siteDepart: 'SecretVilleA',
                siteArrivee: 'DestinationA',
                statut: 'a_faire',
              },
            ],
          });
        }
        return HttpResponse.json({
          status: 'success',
          data: [
            {
              _id: 'mission-b',
              siteDepart: 'Marrakech',
              siteArrivee: 'Safi',
              statut: 'en_cours',
            },
          ],
        });
      }),
      http.post(`${BASE}/api/v1/auth/logout`, () => HttpResponse.json({ status: 'success' })),
      http.post(`${BASE}/api/v1/auth/login`, () =>
        HttpResponse.json({ status: 'success', data: driverSessionB })
      )
    );

    renderApp({
      initialEntries: ['/chauffeur/trajets'],
      initialSession: driverSessionA,
    });

    await user.click(await screen.findByRole('button', { name: /Se deconnecter/i }));

    const emailInput = await screen.findByPlaceholderText(/admin@truckflow.com/i);
    const pwdInput = screen.getByPlaceholderText(/••••••••/i);
    await user.type(emailInput, driverSessionB.email);
    await user.type(pwdInput, 'password123');
    await user.click(screen.getByRole('button', { name: /Se connecter/i }));

    expect(await screen.findByText(/Marrakech/i)).toBeInTheDocument();
    await delay(100);
    expect(screen.queryByText(/SecretVilleA/i)).not.toBeInTheDocument();
  });

  it('6. Redux tableDensity partage entre Maintenance et Analytics', async () => {
    const user = userEvent.setup();

    server.use(
      http.get(`${BASE}/api/v1/pneus`, () =>
        HttpResponse.json({
          status: 'success',
          data: [
            {
              _id: 'p1',
              numeroSerie: 'PN-900',
              etat: 'a_remplacer',
              kilometrageActuel: 39000,
              seuilUsureKm: 40000,
              camionId: { _id: 'c1', immatriculation: '1234-A-50' },
            },
          ],
        })
      ),
      http.get(`${BASE}/api/v2/analytics/drivers/eco-performance`, () =>
        HttpResponse.json({
          status: 'success',
          data: {
            fleetOverview: { consommationMoyenneFlotte: 31.2, totalTrajetsFlotte: 4 },
            drivers: [{ _id: 'd1', nom: 'Ali', prenom: 'Omar', consommationMoyenne: 29.5, ecoScore: 98 }],
          },
        })
      ),
      http.get(`${BASE}/api/v2/analytics/tires/health-matrix`, () =>
        HttpResponse.json({
          status: 'success',
          data: { resumeFlotte: { totalPneus: 1, pneusCritiques: 1 }, projectionBudgetaire: { budgetPrevisionnelTotalDH: 3500 }, repartitionTranches: [] },
        })
      ),
      http.get(`${BASE}/api/v2/analytics/trips/financial-esg`, () =>
        HttpResponse.json({
          status: 'success',
          data: { bilanGlobal: { totalCoutGasoilDH: 5000, emissionsCO2Tonnes: 1.2, totalDistanceKm: 900, totalTrajets: 3 } },
        })
      ),
      http.get(`${BASE}/api/v2/analytics/fleet/utilization-trends`, () =>
        HttpResponse.json({
          status: 'success',
          data: { tauxUtilisationFlottePourcentage: 75, repartitionParStatut: [] },
        })
      )
    );

    renderApp({
      initialEntries: ['/admin/maintenance'],
      initialSession: adminSession,
    });

    const densitySelect = await screen.findByLabelText(/Densite des tableaux/i);
    await user.selectOptions(densitySelect, 'compact');

    const maintTable = await screen.findByRole('table');
    expect(maintTable).toHaveAttribute('data-density', 'compact');

    await user.click(screen.getByRole('link', { name: 'Analytics' }));
    const analyticsTables = await screen.findAllByRole('table');
    expect(analyticsTables.length).toBeGreaterThan(0);
    analyticsTables.forEach((tbl) => expect(tbl).toHaveAttribute('data-density', 'compact'));
  });

  it('7. Analytics partiels et Quota 429: 3 cartes restent utilisables, relance ciblee, et 429 sans boucle', async () => {
    const user = userEvent.setup();
    let tiresCalls = 0;

    server.use(
      http.get(`${BASE}/api/v2/analytics/drivers/eco-performance`, () =>
        HttpResponse.json({
          status: 'success',
          data: { fleetOverview: { consommationMoyenneFlotte: 28.4, totalTrajetsFlotte: 5 }, drivers: [] },
        })
      ),
      http.get(`${BASE}/api/v2/analytics/tires/health-matrix`, () => {
        tiresCalls += 1;
        if (tiresCalls === 1) {
          return HttpResponse.json(
            { message: 'Too Many Requests' },
            { status: 429, headers: { 'Retry-After': '30' } }
          );
        }
        return HttpResponse.json({
          status: 'success',
          data: { resumeFlotte: { totalPneus: 8, pneusCritiques: 1 }, projectionBudgetaire: { budgetPrevisionnelTotalDH: 3500 }, repartitionTranches: [] },
        });
      }),
      http.get(`${BASE}/api/v2/analytics/trips/financial-esg`, () =>
        HttpResponse.json({
          status: 'success',
          data: { bilanGlobal: { totalCoutGasoilDH: 12000, emissionsCO2Tonnes: 2.4, totalDistanceKm: 1800, totalTrajets: 6 } },
        })
      ),
      http.get(`${BASE}/api/v2/analytics/fleet/utilization-trends`, () =>
        HttpResponse.json({
          status: 'success',
          data: { tauxUtilisationFlottePourcentage: 80, repartitionParStatut: [] },
        })
      )
    );

    renderApp({
      initialEntries: ['/admin/analytics'],
      initialSession: adminSession,
    });

    expect(await screen.findByText(/Quota API atteint \(429\)/i)).toBeInTheDocument();
    expect(screen.getByText(/30 secondes/i)).toBeInTheDocument();
    expect(tiresCalls).toBe(1); // No automatic retry loop on 429!

    // Other 3 cards are rendered and usable
    expect(await screen.findByText(/28.4 L\/100km/i)).toBeInTheDocument();
    expect(screen.getByText(/12000 DH/i)).toBeInTheDocument();
    expect(screen.getByText(/80%/i)).toBeInTheDocument();

    // Retry only the failed card
    await user.click(screen.getByRole('button', { name: /Reessayer cette carte/i }));
    expect(await screen.findByText(/3500 DH/i)).toBeInTheDocument();
    expect(tiresCalls).toBe(2);
  });
});
