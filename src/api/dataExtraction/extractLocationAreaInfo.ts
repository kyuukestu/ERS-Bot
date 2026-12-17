import {
  LocationAreaDataScema,
  type LocationAreaData,
} from "../z-schemas/apiSchemas";
import { formatName } from "~/utility/formatting/formatName";

export type LocationAreaInfo = ReturnType<typeof extractLocationAreaInfo>;

export const extractLocationAreaInfo = (
  rawData: unknown,
  parent: {
    location_id: number;
  },
) => {
  const data = LocationAreaDataScema.parse(rawData);

  return {
    id: data.id,
    name: formatName(data.name),
    game_index: data.game_index,
    location_id: parent.location_id,
    location: parent.location,
    region: parent.region,
    encounter_method_rates: data.encounter_method_rates.map((encounter) => ({
      encounter_method: formatName(encounter.encounter_method.name),
      version_details: encounter.version_details.map((version) => ({
        version: formatName(version.version.name),
        rate: version.rate,
      })),
    })),
    names: data.names.map((name) => ({
      name: name.name,
      language: name.language.name,
    })),
    pokemon_encounters: data.pokemon_encounters.map((poke_encounter) => ({
      pokemon: poke_encounter.pokemon.name,
      version_details: poke_encounter.version_details.map((version) => ({
        version: formatName(version.version.name),
        max_chance: version.max_chance,

        encounter_details: version.encounter_details.map((detail) => ({
          min_level: detail.min_level,
          max_level: detail.max_level,
          chance: detail.chance,
          method: formatName(detail.method.name),

          condition_values: detail.condition_values.map((condition) =>
            formatName(condition.name),
          ),

          pokemon_details: detail.pokemon_details,
        })),
      })),
    })),
  };
};
