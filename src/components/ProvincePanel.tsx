import { PEOPLE, personRecord } from '../engine/people';
import { FIRST_DOMAIN, newProvince } from '../engine/province';
import type { ProvinceAction } from '../engine/province';
import type { GameState } from '../engine/types';
import { seasonNumber } from '../engine/people';

export function ProvincePanel({ state, onAction, onTravel, onAdvanceSeason }: {
  state: GameState;
  onAction: (action: ProvinceAction) => void;
  onTravel: () => void;
  onAdvanceSeason: () => void;
}) {
  const ur = state.upperRealm;
  const province = ur.province ?? newProvince(state);
  const letter = PEOPLE.find(person => person.id === province.letterFrom);
  const guest = province.residence === 'guest';
  const inProvince = ur.domain === FIRST_DOMAIN;
  const canAct = inProvince && state.cultivator.alive;
  const hasAction = canAct && state.calendar.actionsRemaining > 0;
  const residence = { guest: 'Ascension Pool guest', patron: 'Cloud Court guest hall',
    charter: 'Independent charter', sanctuary: 'Rainbell Sanctuary' }[province.residence];

  return <div className="stack">
    <div className="province-illustration">
      <div>
        <h3>Azure Cloud Lower Heavens</h3>
        <p>Your first province beyond the Heavenly Gate.</p>
      </div>
    </div>
    <div className="row-between">
      <span>{residence} · {ur.immortalCrystals.toLocaleString()} crystals · {state.calendar.actionsRemaining} actions</span>
      {!inProvince && <button className="btn" onClick={onTravel}>Return to Azure Cloud</button>}
    </div>
    <div className="province-districts">
      <section className="ink-panel card-pad stack">
        <h3>Ascension Pool</h3>
        <p className="tiny">Cloud Court visitors can accept a guest hall. Complete a commission each season to earn the patron’s bonus.</p>
        {guest && <button className="btn btn-jade" disabled={!canAct} onClick={() => onAction('patron')}>Accept sponsorship</button>}
        <button className="btn" disabled={!hasAction || province.lastContractSeason === seasonNumber(state)}
          onClick={() => onAction('contract')}>Take commission · 1 action · +{province.residence === 'patron' ? 100 : 60} crystals</button>
        {province.residence === 'patron' && <span className="tiny">A completed commission pays 100 additional Faith at season end.</span>}
      </section>
      <section className="ink-panel card-pad stack">
        <h3>Cloud Market</h3>
        {guest && <button className="btn" disabled={!canAct || ur.immortalCrystals < 200} onClick={() => onAction('charter')}>Buy residency charter · 200 crystals</button>}
        <button className="btn" disabled={!canAct || ur.immortalCrystals < 50} onClick={() => onAction('incense')}>Buy 150 Faith · 50 crystals</button>
      </section>
      <section className="ink-panel card-pad stack">
        <h3>Rainbell Sanctuary</h3>
        <p className="tiny">Restore the abandoned sanctuary and gain 20% more Immortal Qi when cultivating in Azure Cloud.</p>
        {guest && (province.surveyed ?
          <button className="btn btn-jade" disabled={!canAct || ur.immortalCrystals < 100} onClick={() => onAction('claim')}>Restore sanctuary · 100 crystals</button> :
          <button className="btn" disabled={!hasAction} onClick={() => onAction('survey')}>Survey the ruins · 1 action</button>)}
      </section>
    </div>
    {letter && <div className="list-row"><div><strong>Letter from {letter.name}</strong>
      <div className="tiny">{personRecord(state, letter.id).promise?.status === 'kept'
        ? 'Your promise is still remembered. I heard you made it through the Gate. Write when you find a place to settle.'
        : 'Word of your ascension reached the Stronghold. I still remember your help. Let me know what lies on the other side.'}</div>
    </div></div>}
    <button className="btn" disabled={!state.cultivator.alive} onClick={onAdvanceSeason}>Advance season</button>
  </div>;
}
