import { useState, useRef } from 'react';
import ChampModifier from './ChampModifier.jsx';
import { createEvent } from '../api/beneficiaires.js';
import { useBeneficiaire } from '../context/BeneficiaireContext.jsx';
import { defaultEnd } from '../utils/default-end.js';

const TYPES = {
	1: 'Médical',
	2: 'Paramédical',
	3: 'Aide à domicile',
	4: 'Autres',
	5: 'Proches',
};

const LIEUX = {
	'à domicile': 'À domicile',
	"à l'extérieur": "À l'extérieur",
};

const FORM_VIDE = {
	intitule: '',
	type_evenement_id: '',
	date_debut: '',
	date_fin: '',
	heure_debut: '',
	heure_fin: '',
	lieu: '',
	description: '',
};

const formatDateRecap = (date) => {
	if (!date) return 'Aucune date';

	const [year, month, day] = date.split('-');
	return `${day}/${month}/${year}`;
};

const EventCreation = ({ handleCreation }) => {
	const [formData, setFormData] = useState(FORM_VIDE);
	const [sending, setSending] = useState(false);
	const confirmRef = useRef(null);
	const isEndDateChanged = useRef(false);
	const isEndTimeChanged = useRef(false);
	const formRef = useRef(null);
	const beneficiaireId = useBeneficiaire().actif.id;

	const handleChange = (e) => {
		const { name, value } = e.target;
		setFormData((prev) => ({ ...prev, [name]: value }));
	};

	const updateField = (name) => (value) => {
		const newForm = { ...formData, [name]: value };

		setFormData((prev) => ({ ...prev, [name]: value }));

		if (name === 'date_fin') isEndDateChanged.current = true;
		if (name === 'heure_fin') isEndTimeChanged.current = true;

		if (newForm.date_debut && newForm.heure_debut) {
			const defaultEndData = defaultEnd(newForm.date_debut, newForm.heure_debut);
			if (!isEndTimeChanged.current) {
				setFormData((prev) => ({ ...prev, heure_fin: defaultEndData.heure_fin }));
			}

			if (!isEndDateChanged.current) {
				setFormData((prev) => ({ ...prev, date_fin: defaultEndData.date_fin }));
			}
		} else if (newForm.date_debut && !isEndDateChanged.current) {
			setFormData((prev) => ({ ...prev, date_fin: newForm.date_debut }));
		}
	};

	const handleSubmit = (e) => {
		e.preventDefault();
		const startDate = `${formData.date_debut}T${formData.heure_debut}`;
		const endDate = `${formData.date_fin}T${formData.heure_fin}`;

		if (endDate <= startDate) {
			alert('La fin doit être après le début.');
			return;
		}

		confirmRef.current.showModal();
	};

	const handleCancel = () => {
		confirmRef.current.close();
	};

	const handleConfirm = async () => {
		setSending(true);

		try {
			const payload = {
				...formData,
				type_evenement_id: Number(formData.type_evenement_id),
			};

			await createEvent(beneficiaireId, payload);

			setFormData(FORM_VIDE);
			formRef.current.reset();
			confirmRef.current.close();
			handleCreation();
			isEndDateChanged.current = false;
			isEndTimeChanged.current = false;
		} catch (err) {
			console.error(err);
			alert(err.message);
		} finally {
			setSending(false);
		}
	};

	return (
		<>
			<form onSubmit={handleSubmit} ref={formRef}>
				<ChampModifier
					id="intitule"
					label="Intitulé"
					type="text"
					value={formData.intitule}
					onChange={updateField('intitule')}
					required
					// error={erreurs.intitule}
				/>

				<label htmlFor="type_evenement_id">Type d'événement</label>
				<select
					id="type_evenement_id"
					name="type_evenement_id"
					className="select w-full"
					onChange={handleChange}
					value={formData.type_evenement_id}
					required
				>
					<option value="">---</option>
					{Object.entries(TYPES).map(([id, label]) => (
						<option key={id} value={id}>
							{label}
						</option>
					))}
				</select>

				<ChampModifier
					id="startDate"
					label="Date de début"
					type="date"
					value={formData.date_debut}
					onChange={updateField('date_debut')}
					required
					// error={erreurs.date_debut}
				/>

				<ChampModifier
					id="endDate"
					label="Date de fin"
					type="date"
					value={formData.date_fin}
					onChange={updateField('date_fin')}
					required
					// error={erreurs.date_fin}
				/>

				<ChampModifier
					id="startTime"
					label="Heure de début"
					type="time"
					value={formData.heure_debut}
					onChange={updateField('heure_debut')}
					required
					// error={erreurs.heure_debut}
				/>

				<ChampModifier
					id="endTime"
					label="Heure de fin"
					type="time"
					value={formData.heure_fin}
					onChange={updateField('heure_fin')}
					required
					// error={erreurs.heure_fin}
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
					{Object.entries(LIEUX).map(([valeur, label]) => (
						<option key={valeur} value={valeur}>
							{label}
						</option>
					))}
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
			</form>

			<dialog ref={confirmRef} className="modal">
				<div className="modal-box">
					<h3 className="text-lg font-bold">Confirmer la création ?</h3>
					<dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 py-4">
						<dt className="font-semibold">Intitulé :</dt> <dd>{formData.intitule}</dd>{' '}
						<dt className="font-semibold">Type d'événement :</dt>
						<dd>{TYPES[formData.type_evenement_id]}</dd>
						<dt className="font-semibold">Date de début :</dt>
						<dd>{formatDateRecap(formData.date_debut)}</dd>
						<dt className="font-semibold">Date de fin :</dt>
						<dd>{formatDateRecap(formData.date_fin)}</dd>
						<dt className="font-semibold">Heure de début :</dt>
						<dd>{formData.heure_debut}</dd>
						<dt className="font-semibold">Heure de fin :</dt>
						<dd>{formData.heure_fin}</dd>
						<dt className="font-semibold">Lieu :</dt> <dd>{LIEUX[formData.lieu]}</dd>
						<dt className="font-semibold">Description :</dt>
						<dd>{formData.description || '—'}</dd>
					</dl>
					<div className="modal-action">
						<button
							type="button"
							className="btn btn-accent"
							onClick={handleCancel}
							disabled={sending}
						>
							Modifier
						</button>
						<button
							type="button"
							className="btn btn-primary"
							onClick={handleConfirm}
							disabled={sending}
						>
							{sending ? (
								<span className="loading loading-spinner loading-sm" />
							) : (
								'Confirmer'
							)}
						</button>
					</div>
				</div>
			</dialog>
		</>
	);
};

export default EventCreation;
