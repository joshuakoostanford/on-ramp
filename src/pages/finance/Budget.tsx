import { useOnRamp } from '../../state/store'
import { inputsFor, setFinanceInput } from '../../state/slices/finance'
import { financeDefaults, inputLimits, modelFinance } from '../../engine/finance'
import type { FinanceInput } from '../../engine/finance'
import { financialBaseline } from '../../data/financials'
import { Prov } from '../../ui/Prov'
import { FigureValue, Intro, NumericField, Readout, ScaleBar, dollarRate, dollars } from '../observatory/Readouts'

const fields: { heading: string; lines: (readonly [FinanceInput, string, string?])[] }[] = [
  { heading: 'Support', lines: [['grants', 'Grants', 'cash'], ['corporate', 'Corporate sponsorships', 'cash'], ['individual', 'Individual donations', 'cash'], ['credits', 'In-kind AI credits', 'value']] },
  { heading: 'Operations', lines: [['attendance', 'Seats per workshop'], ['staffing', 'Extra paid staff hours'], ['mentorHours', 'Mentor hours available'], ['continuation', 'Continuation rate', '%']] },
]
const oneDecimal = (value: number) => value.toFixed(1)
const date = new Date(`${financialBaseline.fiscalYearEnd}T12:00:00`).toLocaleDateString('en-US', { dateStyle: 'long' })

export function Budget() {
  const finance = useOnRamp((state) => state.finance)
  const inputs = inputsFor(finance)
  const model = modelFinance(inputs, finance.shocks)
  const scenario = Object.values(finance.shocks).some((status) => status > 0)
  const altered = Object.entries(inputs).some(([key, value]) => value !== financeDefaults[key as FinanceInput])
  const kind = scenario || altered ? 'illustrative' : 'projected'
  const limit = Math.max(1, model.cashSupport, model.cashExpenses, model.inKindSupport, model.creditNeed)
  return <section className="obs-content finance-annual">
    <Intro title="Annual workshop budget" />
    <div className="finance-budget">
      <figure className="finance-ledger" aria-label="Cash and in-kind ledger">
        <figcaption><span>Fiscal year ending {date} <Prov kind="projected" /></span>
          <span>{scenario ? 'Stress scenario active' : 'Baseline funding is uncommitted.'}</span></figcaption>
        <div className="finance-spread">
          <div className="finance-balance" data-deficit={model.surplus < 0}>
            <span>{model.surplus < 0 ? 'Cash deficit' : 'Cash surplus'}</span>
            <FigureValue value={model.surplus} kind={kind} format={dollars} />
          </div>
          <div className="finance-ledger-lines">
            <div className="finance-ledger-line"><span>Cash support</span><ScaleBar value={model.cashSupport / limit} /><FigureValue value={model.cashSupport} kind={kind} format={dollars} /></div>
            <div className="finance-ledger-line"><span>Cash expenses</span><ScaleBar value={model.cashExpenses / limit} tone={model.surplus < 0 ? 'alert' : 'sage'} /><FigureValue value={model.cashExpenses} kind={kind} format={dollars} /></div>
            <NumericField label="Workshops planned" value={inputs.workshops} limits={inputLimits.workshops}
              kind={inputs.workshops === financeDefaults.workshops ? 'projected' : 'illustrative'}
              onChange={value => setFinanceInput(useOnRamp.getState(), 'workshops', value)} />
          </div>
        </div>
      </figure>
      <details className="studio-fold"><summary>Edit budget assumptions</summary>
        <section className="obs-controls" aria-label="Annual assumptions">
          {fields.map(({ heading, lines }) => <fieldset key={heading}>
            <legend className="mono">{heading}</legend>
            {lines.map(([key, label, unit]) => <NumericField key={key} label={label} unit={unit} value={inputs[key]} limits={inputLimits[key]}
              kind={key === 'staffing' || key === 'mentorHours' || key === 'continuation' || inputs[key] !== financeDefaults[key] ? 'illustrative' : 'projected'}
              onChange={(value) => setFinanceInput(useOnRamp.getState(), key, value)} />)}
          </fieldset>)}
          <p className="obs-source">Press Return or leave the field to recalculate.</p>
        </section>
      </details>
      <details className="studio-fold"><summary>Support &amp; funding requirements</summary>
        <div className="finance-ledger-lines">
          <div className="finance-ledger-line"><span>In-kind support</span><ScaleBar value={model.inKindSupport / limit} tone="tan" /><FigureValue value={model.inKindSupport} kind={kind} format={dollars} /></div>
            <div className="finance-ledger-line"><span>Credits used</span><ScaleBar value={model.creditsUsed / limit} tone="tan" /><FigureValue value={model.creditsUsed} kind={kind} format={dollars} /></div>
          </div>
          <dl className="finance-total"><Readout label="Total support" value={model.totalSupport} format={dollars} kind={kind} /><Readout label="Total expenses" value={model.totalExpenses} format={dollars} kind={kind} /></dl>

        <dl className="obs-readouts finance-metrics">
          <Readout label="Break-even cash support" value={model.cashExpenses} format={dollars} kind={kind} note="Cash required for the modeled schedule" />
          <Readout label="Additional cash needed" value={model.fundingGap} format={dollars} kind={kind} />
          <Readout label="Unfunded credit demand" value={model.creditGap} format={dollars} kind="illustrative" />
          <Readout label="Cash funding HHI" value={model.hhi} kind={kind} note="Higher means funding relies on fewer categories" />
          <Readout label="Staffing cost" value={model.staffingCost} format={dollars} kind="illustrative" />
          <Readout label="Infrastructure cost" value={model.infrastructure} format={dollars} kind="illustrative" />
        </dl>
      </details>
      <details className="studio-fold"><summary>{model.cashCovered ? 'Delivery capacity' : 'Unfunded delivery plan'}</summary>
        {!model.cashCovered && <p className="finance-unfunded">This schedule assumes <FigureValue value={model.fundingGap} format={dollars} kind={kind} /> in additional cash. The figures below show capacity, not delivered workshops or actual attendance.</p>}
        <dl className="obs-readouts finance-metrics">
          <Readout label="Workshops that fit" value={model.workshops} kind={kind} note={model.workshops === model.planned ? 'All modeled bookings fit' : 'Limited by facilitators or campus leads'} />
          <Readout label="Projected filled seats" value={model.attendees} kind={kind} note="At modeled demand" />
          <Readout label="Continuing builders" value={model.builders} kind="illustrative" note="Limited by credits and mentor hours" />
          <Readout label="Cash / attendee" value={model.costPerAttendee} format={dollarRate} kind={kind} />
          <Readout label="Cash / continuing builder" value={model.costPerBuilder} format={dollarRate} kind="illustrative" />
          <Readout label="Impact efficiency" value={model.impactEfficiency} format={oneDecimal} kind="illustrative" note="Builders per thousand cash dollars" />
        </dl>
      </details>
    </div>
    <details className="studio-fold finance-model-notes">
      <summary>Model notes</summary>
      <p>Active shocks apply after the budget inputs.</p>
      <p>Each baseline workshop uses <FigureValue value={financialBaseline.suppliesPerWorkshop} format={dollars} kind="projected" /> in supplies and <FigureValue value={financialBaseline.travelPerWorkshop} format={dollars} kind="projected" /> in travel. Fixed cash costs cover follow-up tools, management and fundraising. In-kind credits cannot pay cash expenses.</p>
      <p>Supplies include a base allocation for <FigureValue value={financialBaseline.slotsPerWorkshop} kind="projected" /> seats. Each seat above that adds <FigureValue value={4} format={dollars} kind="illustrative" /> per workshop in both the annual model and stress scenarios.</p>
      <p>The model assumes six staff or volunteer hours per workshop and one mentor hour per continuing builder <Prov kind="illustrative" />. Paid staff cost <FigureValue value={30} format={dollars} kind="illustrative" /> per hour. Added campuses or more than twenty-four annual bookings add paid capacity and infrastructure before delivery <Prov kind="illustrative" />.</p>
      <p>HHI sums the squared shares of cash funding by category. It ranges up to <FigureValue value={10000} kind="illustrative" /> for a single funding category. It does not measure concentration by individual donor.</p>
    </details>
  </section>
}
