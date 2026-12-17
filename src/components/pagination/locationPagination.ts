import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";

import type { LocationInfo } from "~/api/dataExtraction/extractLocationInfo"; 
import type { LocationAreaInfo } from "~/api/dataExtraction/extractLocationAreaInfo"

interface LocationPaginationOptions {
  interaction: ChatInputCommandInteraction;
  location: LocationInfo;
  areas: LocationAreaInfo[];
}

interface EncounterEntry {
  pokemon: string;
  area: string;
  version: string;
  maxChance: number;
  minLevel: number;
  maxLevel: number;
  chance: number;
  method: string;
  conditions: string[];
}

const PAGE_SIZE = 10;

export const locationPaginationList = async ({
  interaction,
  location,
  areas,
}: LocationPaginationOptions) => {
  const encounters: EncounterEntry[] = areas.flatMap((area) =>
    area.pokemon_encounters.flatMap((pokemon) =>
      pokemon.version_details.flatMap((version) =>
        version.encounter_details.map((detail) => ({
          pokemon: pokemon.pokemon,
          area: area.name,
          version: version.version,
          maxChance: version.max_chance,
          minLevel: detail.min_level,
          maxLevel: detail.max_level,
          chance: detail.chance,
          method: detail.method,
          conditions: detail.condition_values,
        })),
      ),
    ),
  );

  const pages: EncounterEntry[][] = [];

  for (let i = 0; i < encounters.length; i += PAGE_SIZE) {
    pages.push(encounters.slice(i, i + PAGE_SIZE));
  }

  let currentPage = 0;

  const buildLocationEmbed = () =>
    new EmbedBuilder()
      .setColor(0x3498db)
      .setTitle(location.name)
      .setDescription(
        [
          `**Region:** ${location.region ?? "Unknown"}`,
          `**Game Indices:** ${
            location.game_indices.length
              ? location.game_indices
                  .map((entry) =>
                    `${entry.game_index} (${entry.generation.name})`,
                  )
                  .join(", ")
              : "None"
          }`,
          `**Areas:** ${
            location.areas.length
              ? location.areas.map((area) => area.name).join(", ")
              : "None"
          }`,
          `**Total Pokémon Encounters:** ${encounters.length}`,
        ].join("\n\n"),
      );

  const buildEncounterEmbed = (page: number) => {
    const description = pages[page]
      .map((encounter) => {
        const level =
          encounter.minLevel === encounter.maxLevel
            ? `${encounter.minLevel}`
            : `${encounter.minLevel}-${encounter.maxLevel}`;

        return [
          `**${encounter.pokemon}**`,
          `Area: ${encounter.area}`,
          `Version: ${encounter.version}`,
          `Method: ${encounter.method}`,
          `Level: ${level}`,
          `Chance: ${encounter.chance}%`,
          encounter.conditions.length
            ? `Conditions: ${encounter.conditions.join(", ")}`
            : null,
        ].filter(Boolean).join("\n");
      })
      .join("\n\n");

    return new EmbedBuilder()
      .setColor(0x3498db)
      .setTitle(`${location.name} | Pokémon Encounters`)
      .setDescription(description)
      .setFooter({
        text: `Page ${page + 2}/${pages.length + 1}`,
      });
  };

  const buildRow = () =>
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("location_previous")
        .setLabel("Previous")
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === 0),

      new ButtonBuilder()
        .setCustomId("location_next")
        .setLabel("Next")
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(currentPage === pages.length),
    );

  const buildCurrentEmbed = () =>
    currentPage === 0
      ? buildLocationEmbed()
      : buildEncounterEmbed(currentPage - 1);

  await interaction.editReply({
    embeds: [buildCurrentEmbed()],
    components: [buildRow()],
  });

  const response = await interaction.fetchReply();

  const collector = response.createMessageComponentCollector({
    time: 120_000,
    filter: (i) => i.user.id === interaction.user.id,
  });

  collector.on("collect", async (i) => {
    if (i.customId === "location_previous") {
      currentPage--;
    } else if (i.customId === "location_next") {
      currentPage++;
    }

    await i.update({
      embeds: [buildCurrentEmbed()],
      components: [buildRow()],
    });
  });

  collector.on("end", async () => {
    await interaction.editReply({
      components: [],
    });
  });
};
