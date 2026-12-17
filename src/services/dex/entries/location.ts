import {
  SlashCommandStringOption,
  type SlashCommandSubcommandBuilder,
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
} from "discord.js";

import { createLocationEmbed } from "~/components/embeds/createLocationEmbed";
import { locationPaginationList } from "~/components/pagination/locationPagination";

import { locationSearchService } from "~/services/dex/fuzzy-search/locationSearchService";
import locationAreasData from "../../../../public/json/location-areas-list.json";
import type { LocationAreaInfo } from "~/api/dataExtraction/extractLocationAreaInfo";

const locationAreas = locationAreasData as unknown as LocationAreaInfo[];

export const buildLocationSubcommand = (
  subcommand: SlashCommandSubcommandBuilder,
) =>
  subcommand
    .setName("location")
    .setDescription("Provides information about a Location.")
    .addStringOption((option: SlashCommandStringOption) =>
      option
        .setName("name")
        .setDescription("The location's name.")
        .setAutocomplete(true)
        .setRequired(true),
    );

export async function autocompleteLocation(
  interaction: AutocompleteInteraction,
) {
  const query = interaction.options.getFocused();

  const results = locationSearchService.search(query);

  await interaction.respond(
    results.slice(0, 25).map((location) => ({
      name: location.name,
      value: location.name,
    })),
  );
}

export async function executeLocation(
  interaction: ChatInputCommandInteraction,
) {
  await interaction.deferReply();

  try {
    const locationName = interaction.options.getString("name", true);

    const locationInfo = locationSearchService.getByName(locationName);

    if (!locationInfo) {
      await interaction.editReply({
        content: "Location not found.",
      });
      return;
    }

    console.log(
      "Selected location:",
      locationInfo.name,
      "w/ ID:",
      locationInfo.id,
    );
    console.log("Location areas in dataset:", locationAreas.length);

    const areas = locationAreas.filter(
      (area) => area.location_id === locationInfo.id,
    );

    console.log("Matched areas:", areas.length);
    console.log(
      "Area names:",
      areas.map((area) => area.name),
    );

    console.log(
      "Total encounters:",
      areas.reduce((total, area) => total + area.pokemon_encounters.length, 0),
    );

    // const embed = createLocationEmbed(locationInfo);

    // await interaction.editReply({
    //   embeds: [embed],
    // });

    await locationPaginationList({
      interaction,
      location: locationInfo,
      areas,
    });
  } catch (error) {
    console.error("Error fetching location data:", error);

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({
        content: "An error occurred while retrieving location information.",
        embeds: [],
        components: [],
      });
    }
  }
}
