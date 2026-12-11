import React, { useEffect, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { api, toApiError } from '../../services/api';
import { Personnel } from '../../types/sgp';
import { Modal } from '../common/Modal';
import { AlertCircle, UserPlus } from 'lucide-react';

interface PersonnelAdminProps {
  onAccessGranted: () => void; // recharge la liste des comptes
}

const INPUT =
  'w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:border-brand-800 focus:ring-2 focus:ring-brand-800/20';
const LABEL = 'block text-xs font-medium text-slate-700 mb-1';

const FICHE_VIDE = { prenom: '', nom: '', matricule: '', poste: '' };
const ACCES_VIDE = { email: '', password: '' };
type MatriculeCheckStatus = 'idle' | 'checking' | 'available' | 'taken' | 'unavailable';
const MATRICULE_VERIFICATION_EN_COURS = 'Attendez la fin de la vérification du matricule.';

export const PersonnelAdmin: React.FC<PersonnelAdminProps> = ({ onAccessGranted }) => {
  const toast = useToast();

  const [creation, setCreation] = useState(false);
  const [fiche, setFiche] = useState(FICHE_VIDE);
  const [personnelCree, setPersonnelCree] = useState<Personnel | null>(null);

  const [acces, setAcces] = useState(ACCES_VIDE);

  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [matriculeCheckStatus, setMatriculeCheckStatus] = useState<MatriculeCheckStatus>('idle');

  useEffect(() => {
    if (!creation || personnelCree) {
      setMatriculeCheckStatus('idle');
      return;
    }

    const matricule = fiche.matricule.trim();
    if (!matricule) {
      setMatriculeCheckStatus('idle');
      return;
    }

    let active = true;
    setMatriculeCheckStatus('checking');
    const timeout = window.setTimeout(() => {
      void api.isMatriculeAvailable(matricule)
        .then((available) => {
          if (!active) return;
          setMatriculeCheckStatus(available ? 'available' : 'taken');
          setFormError((error) => error === MATRICULE_VERIFICATION_EN_COURS ? null : error);
        })
        .catch((error: unknown) => {
          if (!active) return;
          console.error('[SGP] Impossible de vérifier l’unicité du matricule.', error);
          setMatriculeCheckStatus('unavailable');
          setFormError((previousError) =>
            previousError === MATRICULE_VERIFICATION_EN_COURS ? null : previousError
          );
        });
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [creation, fiche.matricule, personnelCree]);

  const premiereErreur = (err: ReturnType<typeof toApiError>) =>
    Object.values(err.errors ?? {})[0]?.[0] || err.message;

  const fermerCreation = () => {
    setCreation(false);
    setFiche(FICHE_VIDE);
    setAcces(ACCES_VIDE);
    setPersonnelCree(null);
    setFormError(null);
  };

  const creerPersonnelEtAcces = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!personnelCree && matriculeCheckStatus === 'taken') {
      setFormError('Ce matricule est déjà attribué à un autre personnel.');
      return;
    }
    if (!personnelCree && matriculeCheckStatus === 'checking') {
      setFormError(MATRICULE_VERIFICATION_EN_COURS);
      return;
    }
    setIsSaving(true);
    let personnel = personnelCree;
    try {
      if (!personnel) {
        personnel = await api.createPersonnel({
          prenom: fiche.prenom.trim(),
          nom: fiche.nom.trim(),
          matricule: fiche.matricule.trim(),
          poste: fiche.poste.trim(),
        });
        setPersonnelCree(personnel);
      }
      await api.grantAccess(personnel.id, {
        email: acces.email.trim(),
        password: acces.password,
      });
      toast.success('Personnel et accès créés', `${personnel.prenom} ${personnel.nom} peut se connecter comme membre.`);
      fermerCreation();
      onAccessGranted();
    } catch (caught) {
      const message = premiereErreur(toApiError(caught));
      setFormError(
        personnel
          ? `La fiche de ${personnel.prenom} ${personnel.nom} est créée, mais son accès n'a pas pu être accordé. ${message} Vous pouvez réessayer sans recréer la fiche.`
          : message
      );
    } finally {
      setIsSaving(false);
    }
  };

  const erreurBloc = formError && (
    <div role="alert" className="flex items-start gap-2 p-3 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl">
      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
      <span>{formError}</span>
    </div>
  );

  const boutons = (libelle: string, onCancel: () => void, disableSubmit = false) => (
    <div className="flex justify-end gap-2 pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
      >
        Annuler
      </button>
      <button
        type="submit"
        disabled={isSaving || disableSubmit}
        className="px-3.5 py-2 text-xs font-medium text-white bg-brand-800 hover:bg-brand-900 rounded-lg disabled:opacity-60"
      >
        {isSaving ? 'Enregistrement…' : libelle}
      </button>
    </div>
  );

  return (
    <section className="bg-white rounded-xl border border-slate-200">
      <div className="flex items-center justify-between gap-3 p-4 border-b border-slate-100">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Créer un personnel</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            La fiche et son accès sont créés ensemble. Tout nouveau compte reçoit le rôle Membre.
          </p>
        </div>
        <button
          onClick={() => {
            setFormError(null);
            setFiche(FICHE_VIDE);
            setAcces(ACCES_VIDE);
            setPersonnelCree(null);
            setCreation(true);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-brand-800 hover:bg-brand-900 rounded-lg shrink-0"
        >
          <UserPlus className="w-3.5 h-3.5" />
          Nouveau personnel et accès
        </button>
      </div>

      <Modal
        isOpen={creation}
        onClose={fermerCreation}
        title={personnelCree ? "Finaliser l'accès" : 'Nouveau personnel et accès'}
        description={
          personnelCree
            ? `La fiche de ${personnelCree.prenom} ${personnelCree.nom} est créée. Renseignez les informations de connexion.`
            : 'Renseignez la fiche et les identifiants pour créer un compte membre.'
        }
        maxWidth="md"
      >
        <form onSubmit={creerPersonnelEtAcces} className="space-y-3">
          {erreurBloc}
          {personnelCree ? (
            <div className="p-3 text-xs bg-slate-50 border border-slate-200 rounded-lg">
              <div className="font-semibold text-slate-900">{personnelCree.prenom} {personnelCree.nom}</div>
              <div className="text-slate-500 mt-0.5">{personnelCree.matricule} · {personnelCree.poste}</div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={LABEL} htmlFor="p-prenom">Prénom</label>
                  <input id="p-prenom" className={INPUT} required value={fiche.prenom} onChange={(e) => setFiche({ ...fiche, prenom: e.target.value })} />
                </div>
                <div>
                  <label className={LABEL} htmlFor="p-nom">Nom</label>
                  <input id="p-nom" className={INPUT} required value={fiche.nom} onChange={(e) => setFiche({ ...fiche, nom: e.target.value })} />
                </div>
              </div>
              <div>
                <label className={LABEL} htmlFor="p-matricule">Matricule</label>
                <input
                  id="p-matricule"
                  className={INPUT}
                  required
                  placeholder="Ex. MAT-00123"
                  value={fiche.matricule}
                  aria-invalid={matriculeCheckStatus === 'taken'}
                  aria-describedby={matriculeCheckStatus !== 'idle' ? 'p-matricule-status' : undefined}
                  onChange={(e) => {
                    setFiche({ ...fiche, matricule: e.target.value });
                    setFormError(null);
                    setMatriculeCheckStatus('checking');
                  }}
                />
                {matriculeCheckStatus === 'checking' && (
                  <p id="p-matricule-status" role="status" className="mt-1 text-[11px] text-slate-500">
                    Vérification du matricule…
                  </p>
                )}
                {matriculeCheckStatus === 'available' && (
                  <p id="p-matricule-status" role="status" className="mt-1 text-[11px] text-emerald-700">
                    Matricule disponible.
                  </p>
                )}
                {matriculeCheckStatus === 'taken' && (
                  <p id="p-matricule-status" role="alert" className="mt-1 text-[11px] text-rose-600">
                    Ce matricule est déjà attribué à un autre personnel.
                  </p>
                )}
                {matriculeCheckStatus === 'unavailable' && (
                  <p id="p-matricule-status" role="status" className="mt-1 text-[11px] text-amber-700">
                    Vérification indisponible ; l’API vérifiera le matricule à la création.
                  </p>
                )}
              </div>
              <div>
                <label className={LABEL} htmlFor="p-poste">Poste</label>
                <input id="p-poste" className={INPUT} required value={fiche.poste} onChange={(e) => setFiche({ ...fiche, poste: e.target.value })} />
              </div>
            </>
          )}
          <div>
            <label className={LABEL} htmlFor="p-email">Adresse e-mail</label>
            <input id="p-email" type="email" autoComplete="off" className={INPUT} required value={acces.email} onChange={(e) => setAcces({ ...acces, email: e.target.value })} />
          </div>
          <div>
            <label className={LABEL} htmlFor="p-password">Mot de passe provisoire (8 caractères minimum)</label>
            <input id="p-password" type="text" autoComplete="off" minLength={8} className={INPUT} required value={acces.password} onChange={(e) => setAcces({ ...acces, password: e.target.value })} />
          </div>
          {boutons(
            personnelCree ? "Réessayer l'accès" : 'Créer le personnel et son accès',
            fermerCreation,
            !personnelCree && (matriculeCheckStatus === 'checking' || matriculeCheckStatus === 'taken')
          )}
        </form>
      </Modal>

    </section>
  );
};
