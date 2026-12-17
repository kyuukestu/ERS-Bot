import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";

import type { LocationInfo } from "~/api/dataExtraction/extractLocationInfo";
import type { LocationAreaInfo } from "~/api/dataExtraction/extractLocationAreaInfo";
import { formatName } from "~/utility/formatting/formatName";

interface LocationPaginationOptions {
  interaction: ChatInputCommandInteraction;
  location: LocationInfo;
  areas: LocationAreaInfo[];
}

const aggregateAreaEncounters = (area: LocationAreaInfo): string[] => {
  return [
    ...new Set(area.pokemon_encounters.map((encounter) => encounter.pokemon)),
  ];
};

const buildAreaFields = (area: LocationAreaInfo) => {
  const pokemon = aggregateAreaEncounters(area);

  return {
    name: formatName(area.name),
    value: pokemon.length
      ? pokemon.map((name) => formatName(name)).join("\n")
      : "No encounters available.",
  };
};

const buildEncounterPages = (
  areaFields: { name: string; value: string }[],
  location: LocationInfo,
) => {
  const fieldsPerPage = 25;
  const maxEmbedCharacters = 5800;

  const fieldPages: {
    name: string;
    value: string;
  }[][] = [];

  let currentFields: { name: string; value: string }[] = [];
  let currentCharacters = 0;

  for (const field of areaFields) {
    const fieldCharacters = field.name.length + field.value.length;

    if (
      currentFields.length >= fieldsPerPage ||
      currentCharacters + fieldCharacters > maxEmbedCharacters
    ) {
      fieldPages.push(currentFields);
      currentFields = [];
      currentCharacters = 0;
    }

    currentFields.push(field);
    currentCharacters += fieldCharacters;
  }

  if (currentFields.length) {
    fieldPages.push(currentFields);
  }

  return fieldPages.map((fields) =>
    new EmbedBuilder()
      .setColor(0x3498db)
      .setTitle(`${location.name} - Encounters`)
      .addFields(fields)
      .setFooter({
        text: `Location ID: ${location.id}`,
      }),
  );
};

export const locationPaginationList = async ({
  interaction,
  location,
  areas,
}: LocationPaginationOptions) => {
  const totalPokemon = areas.reduce(
    (total, area) => total + aggregateAreaEncounters(area).length,
    0,
  );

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
                  .map(
                    (entry) => `${entry.game_index} (${entry.generation.name})`,
                  )
                  .join(", ")
              : "None"
          }`,
          `**Areas:** ${
            location.areas.length
              ? location.areas.map((area) => formatName(area.name)).join(", ")
              : "None"
          }`,
          `**Total Pokémon Entries:** ${totalPokemon}`,
        ].join("\n\n"),
      );

  const areaFields = areas.flatMap(buildAreaFields);

  const encounterEmbeds = buildEncounterPages(areaFields, location);

  const pages = [buildLocationEmbed(), ...encounterEmbeds];

  let currentPage = 0;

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
        .setDisabled(currentPage === pages.length - 1),
    );

  const buildCurrentEmbed = () => pages[currentPage];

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
