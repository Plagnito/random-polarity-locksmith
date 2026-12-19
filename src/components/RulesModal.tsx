import React from 'react';

interface RulesModalProps {
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#221f1c]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Règles du mécanisme"
      onClick={onClose}
    >
      <div
        className="specimen-frame relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-sm p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#cfc3ad] pb-3">
          <h2 className="font-editorial text-2xl font-semibold text-[#221f1c]">
            Règles du mécanisme
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] rounded-sm border border-[#cfc3ad] bg-[#faf7f1] px-3 text-xs font-semibold text-[#221f1c] hover:bg-[#e7dfd0] cursor-pointer whitespace-nowrap"
          >
            Fermer
          </button>
        </div>

        <dl className="mt-4 space-y-3.5 text-sm leading-relaxed text-[#4f473c]">
          <div>
            <dt className="font-semibold text-[#221f1c]">Attraction et répulsion</dt>
            <dd>
              Deux charges de même signe (<span className="font-measure">+ / +</span> ou{' '}
              <span className="font-measure">− / −</span>) se repoussent. Deux charges opposées
              s’attirent. Plus un aimant est proche, plus son effet augmente (loi en{' '}
              <span className="font-measure">1/d²</span>).
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[#221f1c]">Impulsion et départage</dt>
            <dd>
              Chaque impulsion additionne tous les vecteurs actifs et fait avancer la clé
              d’une seule case selon l’axe dominant. En cas d’égalité exacte{' '}
              (<span className="font-measure">|Fx| = |Fy|</span>), l’axe horizontal l’emporte.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[#221f1c]">Écrans en mu-métal et écrans escamotables</dt>
            <dd>
              Une plaque écran annule totalement la contribution d’un aimant lorsqu’elle se
              trouve entre cet aimant et la clé sur la même ligne ou la même colonne. Les écrans
              marqués <span className="font-editorial font-semibold">α</span> ou{' '}
              <span className="font-editorial font-semibold">β</span> se rétractent
              définitivement quand leur relais s’active.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[#221f1c]">Bobines doubles (×2)</dt>
            <dd>
              Un électro-aimant cerclé <span className="font-measure">×2</span> exerce une force
              exactement double à distance égale. Sa part de domination apparaît en pourcentage
              dans la console.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[#221f1c]">Borne d’inversion de charge (±)</dt>
            <dd>
              Lorsque la clé entre sur une dalle <span className="font-measure">±</span>, son
              propre signe s’inverse (<span className="font-measure">+ → −</span> ou{' '}
              <span className="font-measure">− → +</span>). Toutes les attractions et répulsions
              basculent alors immédiatement.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[#221f1c]">Relais et portes</dt>
            <dd>
              Passer sur un relais (<span className="font-editorial font-semibold">α</span>,{' '}
              <span className="font-editorial font-semibold">β</span>) ouvre définitivement la
              porte correspondante pour la tentative en cours. Les portes fermées n’arrêtent
              pas le champ magnétique.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[#221f1c]">Outils d’observation</dt>
            <dd>
              Sous la plaque, activez ou masquez la carte de <strong>boussoles</strong>, la{' '}
              <strong>trajectoire</strong> anticipée et la <strong>trace</strong> de la tentative.
              Sur tactile, le bouton <strong>Tap : voir</strong> évite les inversions accidentelles.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[#221f1c]">Obstacles et annulation</dt>
            <dd>
              Une impulsion bloquée par un mur, une porte fermée, un écran ou un champ nul
              est comptée comme une action. Le bouton <strong>Annuler</strong> rétablit
              exactement l’état précédent, y compris le signe de la clé et la trace.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[#221f1c]">Raccourcis clavier</dt>
            <dd className="font-measure text-xs text-[#5c5347]">
              A–F / 1–6 : inverser un aimant · Espace / Entrée : impulsion · Z : annuler ·
              R : recommencer · H : indice · B : boussoles · T : trajectoire · M : son
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};
