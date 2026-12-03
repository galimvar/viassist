import { useState } from 'react';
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

	const handleChange = (e) => {
		const { name, value } = e.target;
		setFormData((prev) => ({ ...prev, [name]: value }));
	};

	const updateField = (name) => (value) => {
		setFormData((prev) => ({ ...prev, [name]: value }));
	};

	const handleSubmit = (e) => {
		e.preventDefault();
		console.log('À envoyer :', formData);
	};

	return (
		<>
			<form onSubmit={handleSubmit}>
				<label htmlFor="intitule">Intitule</label>
				<select
					id="intitule"
					name="intitule"
					className="select w-full"
					onChange={handleChange}
					value={formData.intitule}
					required
				>
					<option value="">---</option>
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
					value={formData.date_debut}
					onChange={updateField('date_debut')}
					required
					// error={erreurs.startingDate}
				/>

				<ChampModifier
					id="endDate"
					label="Date de fin"
					type="date"
					value={formData.date_fin}
					onChange={updateField('date_fin')}
					required
					// error={erreurs.endingDate}
				/>

				<ChampModifier
					id="startTime"
					label="Heure de début"
					type="time"
					value={formData.heure_debut}
					onChange={updateField('heure_debut')}
					required
					// error={erreurs.startingTime}
				/>

				<ChampModifier
					id="endTime"
					label="Heure de fin"
					type="time"
					value={formData.heure_fin}
					onChange={updateField('heure_fin')}
					required
					// error={erreurs.endingTime}
				/>

				<label htmlFor="place">Lieu</label>
				<select
					id="place"
					className="select w-full"
					name="lieu"
					onChange={handleChange}
					value={formData.lieu}
					required
				>
					<option value="">---</option>
					<option value="home">À domicile</option>
					<option value="away">Distanciel</option>
				</select>

				<ChampModifier
					id="description"
					label="Description"
					type="text"
					value={formData.description}
					onChange={updateField('description')}
					// error={erreurs.description}
				/>
				<button type="submit" className="btn btn-primary w-full mt-2">
					Créer l'événement
				</button>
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
