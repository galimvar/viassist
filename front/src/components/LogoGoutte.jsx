import { useLayoutEffect, useRef } from 'react';
import logo from '../../../conception/visuals_references/logo/logo2.png';

// La goutte apparaît juste sous le bord haut de la fenêtre (marge en px),
// et tombe d'au moins CHUTE_MIN px même si le logo est tout en haut.
const MARGE_HAUT = 24;
const CHUTE_MIN = 80;

// Gouttelettes projetées à l'impact, en px :
// dx = écart horizontal final, dy = hauteur du sommet de l'arc (négatif = vers le haut),
// taille = diamètre de la gouttelette.
// Valeurs irrégulières exprès : une gerbe symétrique paraît mécanique.
const GOUTTELETTES = [
	{ dx: -52, dy: -22, taille: 4 },
	{ dx: -30, dy: -38, taille: 6 },
	{ dx: -12, dy: -46, taille: 5 },
	{ dx: 16, dy: -42, taille: 6 },
	{ dx: 34, dy: -30, taille: 5 },
	{ dx: 56, dy: -18, taille: 3 },
];

// Ondes concentriques au sol, décalées dans le temps ; le délai en ligne
// remplace celui de --animate-onde.
const ONDES = [
	{ largeur: 96, retard: '0.9s' },
	{ largeur: 128, retard: '1.1s' },
	{ largeur: 160, retard: '1.3s' },
];

// Logo Vi'Assist animé : une goutte tombe du haut de la fenêtre, s'écrase au bas
// du texte « Vi'Assist » (50 % / 93 % de l'image), puis un jet d'eau remonte et
// dévoile le logo de bas en haut ; la goutte du sommet se détache à la fin.
// variante 'jet' (défaut) : un jet d'eau séparé dévoile le logo.
// variante 'colonne' : le logo lui-même monte en colonne fine puis s'élargit.
// Animations définies dans index.css ; rien ne bouge si l'utilisateur a demandé
// à réduire les animations (prefers-reduced-motion).
export default function LogoGoutte({ width = 160, variante = 'jet' }) {
	const enColonne = variante === 'colonne';
	const sol = useRef(null);

	// Mesure la distance entre le haut de la fenêtre et le point d'impact, avant
	// le premier affichage (useLayoutEffect), pour que la chute parte du haut.
	useLayoutEffect(() => {
		const hauteur = Math.max(sol.current.getBoundingClientRect().top - MARGE_HAUT, CHUTE_MIN);
		sol.current.style.setProperty('--chute', `-${hauteur}px`);
	}, []);

	return (
		<div className="relative" style={{ width }}>
			{/* block : pas d'espace sous l'image, les % du conteneur = ceux de l'image */}
			<img
				src={logo}
				alt="logo Vi'assist"
				width={width}
				className={
					enColonne
						? 'block motion-safe:animate-logo-colonne origin-[50%_93%]'
						: 'block motion-safe:animate-logo-revele'
				}
			/>

			{/* Jet qui remonte du sol (93 %) jusqu'en haut : même délai, même durée
			    et même courbe que le dévoilement du logo, donc toujours alignés */}
			{!enColonne && (
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-0 motion-reduce:hidden"
				>
					<svg
						viewBox="0 0 20 100"
						preserveAspectRatio="none"
						className="absolute left-1/2 top-0 h-[93%] w-4 -translate-x-1/2 origin-bottom fill-base-300 animate-jet"
					>
						<path d="M8.5 3 Q10 0 11.5 3 L12 70 C12.5 88 16 96 20 100 L0 100 C4 96 7.5 88 8 70 Z" />
					</svg>
					<span className="absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-full rounded-full bg-base-300 animate-goutte-jet" />
				</div>
			)}

			{/* Calque décoratif posé au bas du texte (le « sol ») */}
			<div
				ref={sol}
				aria-hidden="true"
				className="pointer-events-none absolute left-1/2 top-[93%] motion-reduce:hidden"
			>
				<svg
					viewBox="0 0 20 28"
					className="absolute bottom-0 h-[22px] w-4 -translate-x-1/2 origin-bottom fill-base-300 animate-goutte-chute"
				>
					<path d="M10 0 C10 0 20 13 20 18 A10 10 0 0 1 0 18 C0 13 10 0 10 0 Z" />
				</svg>

				{ONDES.map((o) => (
					<span
						key={o.retard}
						className="absolute h-4 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-base-300 animate-onde"
						style={{ width: o.largeur, animationDelay: o.retard }}
					/>
				))}

				{GOUTTELETTES.map((g, i) => (
					<span
						key={i}
						className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-base-300 animate-eclaboussure"
						style={{
							width: g.taille,
							height: g.taille,
							'--dx': `${g.dx}px`,
							'--dy': `${g.dy}px`,
						}}
					/>
				))}
			</div>
		</div>
	);
}
