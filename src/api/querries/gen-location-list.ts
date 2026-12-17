
import axios from "axios";
import fs from "fs";
import path from "path";
import { extractLocationInfo } from "../dataExtraction/extractLocationInfo";

const fetchAllLocations = async () => {
	try {
		console.log("Fetching all locations...");

		// Fetch the list of location URLs
		const { data } = await axios.get(
			"https://pokeapi.co/api/v2/location?limit=10000",
		);

		const results = data.results;

		// Fetch details for each location
		const detailed = await Promise.all(
			results.map(async (location: { name: string; url: string }) => {
				try {
					const { data: details } = await axios.get(location.url);

					return extractLocationInfo(details);
				} catch (err) {
					const message =
						err instanceof Error ? err.message : String(err);

					console.warn(
						`Failed to fetch details for ${location.name}: ${message}`,
					);

					return null;
				}
			}),
		);

		// Filter out failures
		const filtered = detailed.filter((location) => location !== null);

		// Ensure output directory exists
		const outputDir = path.resolve("./public/json");

		if (!fs.existsSync(outputDir)) {
			fs.mkdirSync(outputDir, { recursive: true });
		}

		// Write to JSON
		const outputPath = path.join(outputDir, "locations-list.json");

		fs.writeFileSync(
			outputPath,
			JSON.stringify(filtered, null, 2),
		);

		console.log(`Location list saved to ${outputPath}`);
		console.log(`Total locations: ${filtered.length}`);
	} catch (err) {
		const message = err instanceof Error ? err.message : String(err);

		console.error(`Failed to fetch location list: ${message}`);
	}
};

fetchAllLocations();
