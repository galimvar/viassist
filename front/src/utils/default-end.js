export const defaultEnd = (startDate, startTime) => {
	const dateEnd = new Date(startDate + 'T' + startTime);
	dateEnd.setMinutes(dateEnd.getMinutes() + 60);

	const hours = dateEnd.getHours().toString().padStart(2, '0');
	const minutes = dateEnd.getMinutes().toString().padStart(2, '0');

	const day = dateEnd.getDate().toString().padStart(2, '0');
	const month = (dateEnd.getMonth() + 1).toString().padStart(2, '0');
	const year = dateEnd.getFullYear().toString().padStart(4, '0');

	const time = hours + ':' + minutes;
	const date = year + '-' + month + '-' + day;

	return { date_fin: date, heure_fin: time };
};
