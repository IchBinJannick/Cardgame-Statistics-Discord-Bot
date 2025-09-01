const { SlashCommandBuilder, Guild, userMention } = require('discord.js');

module.exports = {
	data: new SlashCommandBuilder()
		.setName('testbot')
		.setDescription('Tests if interacting with the Bot is working.'),
	async execute(interaction) {
		const user = interaction.user;
		await interaction.reply(`All ready an set up ${user.username}`);
	}
}