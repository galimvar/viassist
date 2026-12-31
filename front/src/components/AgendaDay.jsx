import { useState, useEffect } from 'react';
import { getAgendaDay, deleteEvent } from '../api/beneficiaires.js';
import { useBeneficiaire } from '../context/BeneficiaireContext.jsx';
import { Stethoscope, HouseHeart, UserRoundGroup, Trash } from 'lucide-react';

// Function to adjust the display of the date. Long : vendredi 20 decembre, short : vendredi 20 dec. .
const formaterDateLong = (iso) =>
	new Date(`${iso}T00:00`).toLocaleDateString('fr-FR', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
	});

const formaterDateShort = (iso) =>
	new Date(`${iso}T00:00`).toLocaleDateString('fr-FR', {
		weekday: 'long',
		day: 'numeric',
		month: 'short',
	});

// Setup class color for the events regarding their type
const COULEURS = {
	Médical: 'bg-blue-100 text-blue-700 border-blue-300',
	Paramédical: 'bg-blue-100 text-blue-700 border-blue-300',
	Autres: 'bg-green-100 text-green-700 border-green-300',
	Proches: 'bg-green-100 text-green-700 border-green-300',
};
const COULEUR_DEFAUT = 'bg-orange-100 text-orange-700';

// Creating an empty array of 24 index from array-like {length: 24}. "_" means we do not use the orignal value which is undefined and we replace it by i.
// So for each with loop we return i as the value of each index.
const HEURES = Array.from({ length: 24 }, (_, i) => i);

//Setup of high for every bloc and separation between lines of agenda background
const HAUTEUR_HEURES = 3;

const AgendaDay = ({ decalage, dateFormat, refreshCount }) => {
	const [data, setData] = useState();
	const [events, setEvents] = useState([]);
	const beneficiaireId = useBeneficiaire().actif.id;

	const handleDelete = async (eventId) => {
		// 1. Confirmation : si l'utilisateur annule, on s'arrête là
		const delValidation = window.confirm('Supprimer cet événement ?');
		if (!delValidation) return;

		try {
			// 2. Suppression côté back
			await deleteEvent(beneficiaireId, eventId);

			// 3. Retirer l'événement de l'affichage
			setEvents((prev) => prev.filter((evenement) => evenement.id !== eventId));
		} catch (err) {
			// 4. Le back a refusé (403, 404...) : on affiche son message
			alert(err.message);
		}
	};

	useEffect(() => {
		const chargerData = async () => {
			const json = await getAgendaDay(beneficiaireId, decalage);
			setData(json);
			dateFormat({
				long: formaterDateLong(Object.keys(json)[0]),
				short: formaterDateShort(Object.keys(json)[0]),
			});

			setEvents(Object.values(json)[0]);
		};
		chargerData();
	}, [decalage, beneficiaireId, dateFormat, refreshCount]);

	if (!data)
		return (
			<div className="flex justify-self-center items-center h-[60dvh]">
				<span className="loading loading-spinner w-24 text-info "></span>
			</div>
		);

	const statsTypeEvents = { medical: 0, intervention: 0, family: 0 };
	for (const event of events) {
		if (
			event.type_evenement.intitule.toLowerCase() === 'paramédical' ||
			event.type_evenement.intitule.toLowerCase() === 'médical'
		)
			statsTypeEvents.medical += 1;
		if (event.type_evenement.intitule.toLowerCase() === 'aide à domicile')
			statsTypeEvents.intervention += 1;
		if (
			event.type_evenement.intitule.toLowerCase() === 'proches' ||
			event.type_evenement.intitule.toLowerCase() === 'autres'
		)
			statsTypeEvents.family += 1;
	}

	return (
		<>
			<section>
				<ul className="grid grid-cols-[1fr_1fr_1fr] lg:gap-10 gap-5">
					<li className="col-start-1 grid grid-cols-[1fr_1fr] ">
						<Stethoscope
							color="blue"
							className="justify-self-end lg:size-8 size-5 self-center mr-1"
						/>
						<span className="lg:text-base text-xs text-blue-700">
							{statsTypeEvents.medical} Médical/Paramédical
						</span>
					</li>
					<li className="col-start-2 grid grid-cols-[1fr_1fr]">
						<HouseHeart
							size={32}
							color="orange"
							className="justify-self-end lg:size-8 size-5 self-center mr-1"
						/>
						<span className="lg:text-base text-xs text-orange-700">
							{statsTypeEvents.intervention} Aide à domicile
						</span>
					</li>
					<li className="col-start-3 grid grid-cols-[1fr_1fr]">
						<UserRoundGroup
							size={32}
							color="green"
							className="justify-self-end lg:size-8 size-5 self-center mr-1"
						/>
						<span className="lg:text-base text-xs text-green-700">
							{statsTypeEvents.family} Proche/Autre
						</span>
					</li>
				</ul>
			</section>
			{/*The section is about the display bloc of the agenda */}
			<section
				id="displayWindow"
				className="border rounded-box bg-base-200 w-[66dvw] grid grid-cols-[1fr_9fr] overflow-y-auto h-[66dvh]"
			>
				{/* Colonne 1 : Time display */}
				<div
					aria-hidden="true"
					className="grid grid-rows-[repeat(24,3rem)] justify-self-center"
				>
					{/* Display of the time reference. padStart to avoid having one digit - from 9:00 to 09:00*/}
					{HEURES.map((hour) => (
						<p
							key={hour}
							className="self-start -translate-y-1/2 text-sm first:invisible"
						>
							{String(hour).padStart(2, '0')}:00
						</p>
					))}
				</div>

				{/* Colonne 2 : lines + futurs events */}
				<div className="relative">
					{/* Lines display */}
					<div aria-hidden="true" className="grid grid-rows-[repeat(24,3rem)] ">
						{HEURES.map((hour) => (
							<div
								key={hour}
								className="border-t border-black first:border-t-0 mx-1 mr-3"
							/>
						))}
					</div>

					{/* Event display */}
					<div id="events">
						{events.map((element) => {
							const [hour, minute] = element.heure_debut.split(':').map(Number);
							// Calcul where the even have to be place in the agenda
							const y = ((hour * 60 + minute) * HAUTEUR_HEURES) / 60;

							return (
								// Each event will be displayed as follow
								<details
									className={`absolute group top-0 inset-x-1 collapse bg-base-100 border border-base-300 w-[55dvw] open:z-10 justify-self-center ${COULEURS[element.type_evenement.intitule] ?? COULEUR_DEFAUT}`}
									name="my-accordion-det-1"
									open
									key={element.id}
									style={{ transform: `translateY(${y}rem)` }}
								>
									{/* Here is the name and time of the event. padStart is to prevent the minutes to display incorrectly */}
									<summary className="collapse-title font-semibold text-base flex items-center justify-between">
										<div>
											<time>
												{`${hour}:${String(minute).padStart(2, '0')}`}{' '}
											</time>
											<span>{element.intitule}</span>
										</div>
										<div className="hidden group-open:inline-flex">
											<button
												type="button"
												className="btn btn-square size-8"
												aria-label="bouton supprimer"
												onClick={(e) => {
													{
														e.preventDefault();
														handleDelete(element.id);
													}
												}}
											>
												<Trash color="red" />
											</button>
										</div>
									</summary>

									{/* Here is the commentary section of each events */}
									<section className="collapse-content text-sm">
										<dl>
											<dt>Description :</dt>
											<dd>{element.description}</dd>
										</dl>
									</section>
								</details>
							);
						})}
					</div>
				</div>
			</section>
		</>
	);
};

export default AgendaDay;
