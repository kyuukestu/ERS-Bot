import { LocationDataSchema, type LocationData } from "../z-schemas/apiSchemas";
import { formatName } from "~/utility/formatting/formatName";

export type LocationInfo = ReturnType<typeof extractLocationInfo>;

export const extractLocationInfo = (rawData: unknown) => {
  const data = LocationDataSchema.parse(rawData);


  return {
    id: data.id,
    name: formatName(data.name),
    region: data.region ? formatName(data.region.name) : null,
    game_indices: data.game_indices,
    areas: data.areas.map((area) => ({
      name: area.name
    }))
  }
}
