import { EmbedBuilder } from "discord.js";
import type { LocationInfo } from "~/api/dataExtraction/extractLocationInfo"; 
import { formatName } from "~/utility/formatting/formatName";

export const createLocationEmbed = (location: LocationInfo) => {
  const generations = [
    ...new Set(
      location.game_indices.map((game) =>
        formatName(game.generation.name),
      ),
    ),
  ];

  const areaLines: string[] = [];

  for (const area of location.areas) {
    const nextLine = `• ${area.name}`;
    const remaining = location.areas.length - areaLines.length - 1;
    const suffix = remaining > 0 ? `\n…and ${remaining} more` : "";

    if (`${[...areaLines, nextLine].join("\n")}${suffix}`.length > 1024) {
      break;
    }

    areaLines.push(nextLine);
  }

  const omittedAreas = location.areas.length - areaLines.length;

  const areaDescription = [
    ...areaLines,
    ...(omittedAreas > 0 ? [`…and ${omittedAreas} more`] : []),
  ].join("\n");

  return new EmbedBuilder()
    .setColor(0x3498db)
    .setTitle(location.name)
    .addFields(
      {
        name: "Region",
        value: location.region ?? "Unknown",
        inline: true,
      },
      {
        name: "Game Generations",
        value: generations.join(", ") || "Unknown",
        inline: true,
      },
      {
        name: `Location Areas (${location.areas.length})`,
        value: areaDescription || "No location areas available.",
      },
    )
    .setFooter({
      text: `Location ID: ${location.id}`,
    });
};
