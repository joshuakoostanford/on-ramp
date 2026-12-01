import { useOnRamp } from '../../state/store'
import { inputsFor, setFinanceInput } from '../../state/slices/finance'
import { financeDefaults, inputLimits, modelFinance } from '../../engine/finance'
import type { FinanceInput } from '../../engine/finance'
import { financialBaseline } from '../../data/financials'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { FigureValue, Intro, NumericField, Readout, ScaleBar, dollarRate, dollars } from '../observatory/Readouts'

const fields: { heading: string; lines: (readonly [FinanceInput, string, string?])[] }[] = [
  { heading: 'Support', lines: [['grants', 'Grants', 'cash'], ['corporate', 'Corporate sponsorships', 'cash'], ['individual', 'Individual donations', 'cash'], ['credits', 'In-kind AI credits', 'value']] },
  { heading: 'Operations', lines: [['workshops', 'Workshops planned'], ['attendance', 'Seats per workshop'], ['staffing', 'Extra paid staff hours'], ['mentorHours', 'Mentor hours available'], ['continuation', 'Continuation rate', '%']] },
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
  return <section className="obs-content">
    <Intro index="Annual model / funding and delivery" title="Keep the line running" action={<Button to="/finance/stress" variant="quiet">Open stress test ↗</Button>}>
      <p>Change a line and see what can still run. The baseline is a projection, not committed funding.</p>
    </Intro>
    <div className="obs-strip">
      <span className="mono">Fiscal year ending {date} <Prov kind="projected" /></span>
      {scenario && <span className="obs-strip-key mono">Stress scenario active</span>}
    </div>
    <div className="obs-model-split finance-budget">
      <section className="obs-controls" aria-label="Annual assumptions">
        {fields.map(({ heading, lines }) => <fieldset key={heading}>
          <legend className="mono">{heading}</legend>
          {lines.map(([key, label, unit]) => <NumericField key={key} label={label} unit={unit} value={inputs[key]} limits={inputLimits[key]}
            kind={key === 'staffing' || key === 'mentorHours' || key === 'continuation' || inputs[key] !== financeDefaults[key] ? 'illustrative' : 'projected'}
            onChange={(value) => setFinanceInput(useOnRamp.getState(), key, value)} />)}
        </fieldset>)}
        <p className="obs-source">Enter a value, then press Return or leave the field to recalculate. Stress scenarios apply after these assumptions.</p>
      </section>
      <div>
        <figure className="finance-ledger" aria-label="Cash and in-kind ledger">
          <figcaption className="mono">Annual ledger <Prov kind={kind} /></figcaption>
          <div className="finance-balance" data-deficit={model.surplus < 0}>
            <span className="mono">{model.surplus < 0 ? 'Cash deficit' : 'Cash surplus'}</span>
            <FigureValue value={model.surplus} kind={kind} format={dollars} />
          </div>
          <div className="finance-ledger-lines">
            <div className="finance-ledger-line"><span>Cash support</span><ScaleBar value={model.cashSupport / limit} /><FigureValue value={model.cashSupport} kind={kind} format={dollars} /></div>
            <div className="finance-ledger-line"><span>Cash expenses</span><ScaleBar value={model.cashExpenses / limit} tone={model.surplus < 0 ? 'alert' : 'sage'} /><FigureValue value={model.cashExpenses} kind={kind} format={dollars} /></div>
            <div className="finance-ledger-line"><span>In-kind support</span><ScaleBar value={model.inKindSupport / limit} tone="tan" /><FigureValue value={model.inKindSupport} kind={kind} format={dollars} /></div>
            <div className="finance-ledger-line"><span>Credits used</span><ScaleBar value={model.creditsUsed / limit} tone="tan" /><FigureValue value={model.creditsUsed} kind={kind} format={dollars} /></div>
          </div>
          <dl className="finance-total"><Readout label="Total support" value={model.totalSupport} format={dollars} kind={kind} /><Readout label="Total expenses" value={model.totalExpenses} format={dollars} kind={kind} /></dl>
        </figure>
        <h3 className="obs-rule-title">Delivery and follow-through</h3>
        <dl className="obs-readouts finance-metrics">
          <Readout label="Workshops delivered" value={model.workshops} kind={kind} note={model.workshops === model.planned ? 'All modeled bookings fit' : 'Limited by facilitators or campus leads'} />
          <Readout label="Annual attendees" value={model.attendees} kind={kind} note="Filled seats, at modeled demand" />
          <Readout label="Continuing builders" value={model.builders} kind="illustrative" note="Limited by credits and mentor hours" />
          <Readout label="Cash / attendee" value={model.costPerAttendee} format={dollarRate} kind={kind} />
          <Readout label="Cash / continuing builder" value={model.costPerBuilder} format={dollarRate} kind="illustrative" />
          <Readout label="Impact efficiency" value={model.impactEfficiency} format={oneDecimal} kind="illustrative" note="Builders per thousand cash dollars" />
        </dl>
        <h3 className="obs-rule-title">Funding requirements</h3>
        <dl className="obs-readouts finance-metrics">
          <Readout label="Break-even cash support" value={model.cashExpenses} format={dollars} kind={kind} note="Cash required for the modeled schedule" />
          <Readout label="Additional cash needed" value={model.fundingGap} format={dollars} kind={kind} />
          <Readout label="Unfunded credit demand" value={model.creditGap} format={dollars} kind="illustrative" />
          <Readout label="Cash funding HHI" value={model.hhi} kind={kind} note="Higher means more dependence on fewer sources" />
          <Readout label="Staffing cost" value={model.staffingCost} format={dollars} kind="illustrative" />
          <Readout label="Infrastructure cost" value={model.infrastructure} format={dollars} kind="illustrative" />
        </dl>
      </div>
    </div>
    <details className="finance-method">
      <summary>Model notes</summary>
      <p>Each baseline workshop uses <FigureValue value={financialBaseline.suppliesPerWorkshop} format={dollars} kind="projected" /> in supplies and <FigureValue value={financialBaseline.travelPerWorkshop} format={dollars} kind="projected" /> in travel. Fixed cash costs cover follow-up tools, management and fundraising. In-kind credits cannot pay cash expenses.</p>
      <p>The model assumes six staff or volunteer hours per workshop and one mentor hour per continuing builder <Prov kind="illustrative" />. Paid staff cost <FigureValue value={30} format={dollars} kind="illustrative" /> per hour. Added campuses or more than twenty-four annual bookings add paid capacity and infrastructure before delivery <Prov kind="illustrative" />.</p>
      <p>HHI sums the squared shares of cash funding by category. It ranges up to <FigureValue value={10000} kind="illustrative" /> for a single funding category. It does not measure concentration by individual donor.</p>
    </details>
  </section>
}
