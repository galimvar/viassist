import { useState, useEffect } from 'react';
import ChampModifier from './ChampModifier.jsx';

const EventCreation = () => {
	const [formData, setFormData] = useState({
		intitule: '',
		date_debut: '',
		date_fin: '',
		heure_debut: '',
		heure_fin: '',
		lieu: '',
		description: '',
	});

	const [intitule, setIntitule] = useState();
	const [startingDate, setStartingDate] = useState();
	const [endingDate, setEndingDate] = useState();
	const [startingTime, setStartingTime] = useState();
	const [endingTime, setEndingTime] = useState();
	const [place, setPlace] = useState();
	const [description, setDescription] = useState();

	return (
		<>
			<form>
				<label htmlFor="intitule">Intitule</label>
				<select
					id="intitule"
					className="select w-full"
					onChange={(e) => setIntitule(e.target.value)}
					required
				>
					<option>---</option>
					<option value="paramedical">Paramédical</option>
					<option value="medical">Médical</option>
					<option value="aide à domicile">Aide à domicile</option>
					<option value="proches">Proches</option>
					<option value="autres">Autres</option>
				</select>
				<ChampModifier
					id="startDate"
					label="Date de début"
					type="date"
					value={startingDate}
					onChange={(e) => setStartingDate(e.target.value)}
					// error={erreurs.startingDate}
				/>
				<ChampModifier
					id="endDate"
					label="Date de fin"
					type="date"
					value={endingDate}
					onChange={(e) => setEndingDate(e.target.value)}
					// error={erreurs.endingDate}
				/>
				<ChampModifier
					id="startTime"
					label="Heure de début"
					type="time"
					value={startingTime}
					onChange={(e) => setStartingTime(e.target.value)}
					// error={erreurs.startingTime}
				/>
				<ChampModifier
					id="endTime"
					label="Heure de fin"
					type="time"
					value={endingTime}
					onChange={(e) => setEndingTime(e.target.value)}
					// error={erreurs.endingTime}
				/>
				<label htmlFor="place">Lieu</label>
				<select
					id="place"
					className="select w-full"
					onChange={(e) => setPlace(e.target.value)}
					required
				>
					<option>---</option>
					<option value="home">À domicile</option>
					<option value="away">Distanciel</option>
				</select>
				<ChampModifier
					id="description"
					label="Description"
					type="text"
					value={description}
					onChange={(e) => setDescription(e.target.value)}
					// error={erreurs.description}
				/>
				{/* 
				<label htmlFor="endingDate">Date de fin</label>
				<input name="endingDate" type="date" />

				<label htmlFor="startingTime">Heure de début</label>
				<input name="startingTime" type="time" />

				<label htmlFor="endingTime">Heure de fin</label>
				<input name="endingTime" type="time" />

				<label htmlFor="place">Lieu</label>
				<input name="place" type="text" />

				<label htmlFor="description">Description</label>
				<input name="description" type="text" /> */}
			</form>
		</>
	);
};

export default EventCreation;
