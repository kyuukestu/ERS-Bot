
import axios from "axios";
import fs from "fs";
import path from "path";
import locations from "~/../public/json/locations-list.json";
import { extractLocationAreaInfo } from "../dataExtraction/extractLocationAreaInfo";

const fetchAllLocationAreas = async () => {
	try {
		console.log("Fetching all location areas...");

		// Collect unique areas from the generated location dataset
		const areas = locations.flatMap((location) =>
			location.areas.map((area) => ({
        name: area.name,
				location_id: location.id,
				location: location.name,
				region: location.region,
			})),
		);

		console.log(`Found ${areas.length} location areas.`);

		// Fetch details for each location area
		const detailed = await Promise.all(
			areas.map(async (area) => {
				try {
					const { data: details } = await axios.get(
						`https://pokeapi.co/api/v2/location-area/${area.name}`,
					);

					return extractLocationAreaInfo(details, { location_id: area.location_id,});
				} catch (err) {
					const message =
						err instanceof Error ? err.message : String(err);

					console.warn(
						`Failed to fetch details for ${area.name}: ${message}`,
					);

					return null;
				}
			}),
		);

		// Filter out failures
		const filtered = detailed.filter((area) => area !== null);

		// Ensure output directory exists
		const outputDir = path.resolve("./public/json");

		if (!fs.existsSync(outputDir)) {
			fs.mkdirSync(outputDir, { recursive: true });
		}

		// Write to JSON
		const outputPath = path.join(
			outputDir,
			"location-areas-list.json",
		);

		fs.writeFileSync(
			outputPath,
			JSON.stringify(filtered, null, 2),
		);

		console.log(`Location area list saved to ${outputPath}`);
		console.log(`Total location areas: ${filtered.length}`);
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);

		console.error(`Failed to fetch location areas: ${message}`);
	}
};

fetchAllLocationAreas();
