// First-run seed. These are ordinary, editable records (not demo data) — the
// onboarding sheet asks the user to confirm or edit them. This file is the ONLY
// place employer-specific values may appear in the codebase.

const SEED_EMPLOYER = 'Emperor Design Consultants Limited';
const INVOICING = {
  invoice_cycle: 'monthly', invoice_send_to: 'invoices@emperor.works',
  preinvoice_contact_name: 'Jenny Rehling', preinvoice_contact_email: 'jenny.rehling@emperor.works',
  po_required: true, po_mask: 'EMP######', require_timesheets: true,
  invoice_process_notes: 'At the end of each calendar month, email Jen to confirm the hours and amount; she checks them and issues a PO number. Put the PO on every invoice exactly as EMP123456 (no spaces — it is auto-read). Send the invoice itself (with the PO on it) only to the invoices address, never via anyone else, and never before Jen has confirmed. All timesheets must be up to date.',
};

const COMPANY_DETAILS = {
  address: 'The White Chapel Building\n10 Whitechapel High Street\nLondon E1 8QS\nUnited Kingdom',
  registration_number: '3160710', tax_number: '271321140',
};
const OWN_PREFIX = 'JA-'; // freelancer's own invoice numbering — never the client's PO prefix

// One-time updates for installs seeded by an earlier version. Each runs once (tracked in meta)
// and only fills fields that are still empty, so user edits are never overwritten.
export const SEED_UPGRADES = [{
  id: 'upgrade-2026-11-invoicing-process',
  reason: 'Client invoicing process added (app update)',
  apply: S => {
    const emp = S.employers.find(e => e.legal_name === SEED_EMPLOYER);
    if (!emp) return [];
    return S.contracts.filter(c => c.employer_id === emp.id && !c.invoice_cycle && !c.invoice_send_to && !c.po_mask)
      .map(c => ['contracts', { id: c.id, ...INVOICING }]);
  },
}, {
  // The first version seeded invoice numbers as "EMP-0001", which looks like the client's PO format.
  id: 'upgrade-2026-12-own-invoice-numbers',
  reason: 'Own invoice numbering (not the client PO prefix) and company details added (app update)',
  apply: S => {
    const emp = S.employers.find(e => e.legal_name === SEED_EMPLOYER);
    if (!emp) return [];
    const out = [];
    const patch = { id: emp.id };
    if (emp.invoice_prefix === 'EMP-') patch.invoice_prefix = OWN_PREFIX;
    for (const [k, v] of Object.entries(COMPANY_DETAILS)) if (!emp[k]) patch[k] = v;
    if (Object.keys(patch).length > 1) out.push(['employers', patch]);
    const cids = new Set(S.contracts.filter(c => c.employer_id === emp.id).map(c => c.id));
    for (const inv of S.invoices.filter(i => cids.has(i.contract_id) && /^EMP-\d+$/.test(i.invoice_number))) {
      out.push(['invoices', { id: inv.id, invoice_number: OWN_PREFIX + inv.invoice_number.slice(4), previous_invoice_number: inv.invoice_number }]);
    }
    return out;
  },
}];

export function seedRecords(uid, now) {
  const employerId = uid(), contractId = uid();
  const stamp = { created_at: now, updated_at: now };
  return {
    profile: [{
      id: 'me', full_name: 'Joseph Albino', display_name: 'Joseph Albino', address: '', email: '', phone: '',
      tax_id: '', home_currency: 'PHP', home_timezone: 'Asia/Manila', daily_availability_limit_minutes: 360,
      logo: '', ...stamp,
    }],
    employers: [{
      id: employerId, legal_name: SEED_EMPLOYER, display_name: 'Emperor', ...COMPANY_DETAILS, primary_contact_name: 'Kellie Evans', primary_contact_role: '',
      primary_contact_email: '', billing_contact_name: '', billing_contact_email: '', logo: '',
      default_currency: 'GBP', default_timezone: 'Europe/London', invoice_prefix: OWN_PREFIX, invoice_next_seq: 1,
      accent: '#1f4e79', notes: '', status: 'active', ...stamp,
    }],
    contracts: [{
      id: contractId, employer_id: employerId, title: 'Freelance design support', start_date: '2026-11-09',
      end_date: '2027-05-31', currency: 'GBP', primary_timezone: 'Asia/Manila', secondary_timezone: 'Europe/London',
      approval_contact_name: 'Kellie Evans', approval_contact_email: '',
      work_arrangement: 'Pay as you play; hours may vary. Hours to be agreed and approved in advance.',
      invoice_requirements: 'Detailed timesheets',
      payment_terms_text: 'Whenever possible within 14 working days of receipt', payment_terms_working_days: 14,
      end_behavior_text: 'Automatically ends 31 May 2027 unless ended earlier under the agreement',
      daily_availability_limit_minutes: null, reporting_anchor_date: '2026-11-09', status: 'active',
      ...INVOICING, ...stamp,
    }],
    rates: [{
      id: uid(), contract_id: contractId, hourly_rate: '25.00', currency: 'GBP', effective_from: '2026-11-09',
      effective_to: null, notes: 'Initial contract rate', ...stamp,
    }],
  };
}
