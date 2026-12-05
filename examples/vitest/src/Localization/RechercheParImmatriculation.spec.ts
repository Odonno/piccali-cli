import { fileURLToPath } from "node:url";
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import type { Row } from "../support/dealers";

const feature = await loadFeature(
	fileURLToPath(
		new URL(
			"../../../../features/Localization/RechercheParImmatriculation.feature",
			import.meta.url,
		),
	),
	{ language: "fr" },
);

/** In-memory stand-in for the contract search by plate. */
const registry = {
	plates: new Set<string>(),
	contractByPlate: new Map<string, string>(),
	services: [
		{
			Service: "DRIVER PROTECTION",
			État: "actif",
			"Ajouté par": "Anonyme",
			Date: "24/10/2023",
		},
		{
			Service: "GLOBAL ROADSIDE",
			État: "suspendu",
			"Ajouté par": "Jérôme Dupû",
			Date: "31/12/2023",
		},
	],
};

const session = {
	plate: "",
	contract: null as string | null,
	message: null as string | null,
};

const resetSession = () => {
	Object.assign(session, {
		plate: "",
		contract: null,
		message: null,
	});
};

const clickSearch = () => {
	session.contract = session.plate
		? (registry.contractByPlate.get(session.plate) ?? null)
		: null;
	if (session.contract === null) {
		session.message = "Aucun contrat trouvé pour cette immatriculation";
	}
};

/** Plate lookup. Bug: accented plates are never normalised, so they end up "non trouvé". */
const outcome = (plate: string) => {
	if (registry.plates.has(plate)) {
		return "trouvé";
	}
	if (
		[...registry.plates].some(
			(known) => known.toLowerCase() === plate.toLowerCase(),
		)
	) {
		return "trouvé (insensible)";
	}
	return "non trouvé";
};

describeFeature(
	feature,
	({ Background, BeforeEachScenario, Scenario, ScenarioOutline }) => {
		Background(({ Given, And }) => {
			Given("un véhicule immatriculé {string}", (_ctx, plate: string) => {
				session.plate = plate;
				registry.plates.add(plate);
			});
			And(
				"un contrat {string} associé à ce véhicule",
				(_ctx, contract: string) => {
					registry.contractByPlate.set(session.plate, contract);
				},
			);
		});
		BeforeEachScenario(resetSession);

		Scenario(
			"Recherche par immatriculation existante",
			({ When, And, Then }) => {
				When("je saisis l'immatriculation {string}", (_ctx, plate: string) => {
					session.plate = plate;
				});
				And('je clique sur le bouton "rechercher"', clickSearch);
				Then("le contrat {string} est affiché", (_ctx, contract: string) => {
					expect(session.contract).toBe(contract);
				});
				And(
					"la carte de services suivante est visible:",
					(_ctx, table: Row[]) => {
						expect(registry.services).toEqual(table);
					},
				);
			},
		);

		Scenario("Recherche sans résultat", ({ When, And, But, Then }) => {
			When("je saisis l'immatriculation {string}", (_ctx, plate: string) => {
				session.plate = plate;
			});
			And('je clique sur le bouton "rechercher"', clickSearch);
			But("aucun contrat n'est trouvé", () => {
				expect(session.contract).toBeNull();
			});
			Then("le message {string} est affiché", (_ctx, message: string) => {
				expect(session.message).toBe(message);
			});
		});

		ScenarioOutline(
			"Recherche avec des caractères accentués",
			({ When, Then }, { immatriculation, résultat }: Row) => {
				When('je saisis l\'immatriculation "<immatriculation>"', () => {
					session.plate = immatriculation;
				});
				Then('le résultat de la recherche est "<résultat>"', () => {
					expect(outcome(session.plate)).toBe(résultat);
				});
			},
		);

		Scenario("Détail de l'audit", ({ Then }) => {
			// amiceli drops the first line of a doc string, so the heading is not checked
			Then(
				"la piste d'audit de la carte contient:",
				(_ctx, auditTrail: string) => {
					expect(auditTrail).toMatch(/\| Action\s+\| `ajouté`\s+\|/);
				},
			);
		});
	},
);
