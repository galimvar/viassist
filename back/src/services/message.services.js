import * as messageModel from '../models/message.models.js';

export async function getMessagesByDate(date, beneficiaireId) {
	const messages = await messageModel.findMessagesByDate(date, beneficiaireId);
	return messages;
}
