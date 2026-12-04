/**
 * Example inputs for the "Try an example" buttons. These are inputs only: everything shown
 * about them comes from running the engine. Real identifiers are taken from
 * fixtures/identifiers.json; constructed ones are marked in the comments.
 */

export interface Example {
  id: 'cin' | 'llpin' | 'mixed';
  label: string;
  description: string;
  lines: string[];
}

export const EXAMPLES: Example[] = [
  {
    id: 'cin',
    label: 'CINs',
    description: 'Six real company CINs from government sources and filings',
    lines: [
      'L17110MH1973PLC019786', // assignment example
      'L32102KA1945PLC020800', // S2
      'U72900GJ2007PLC105869', // S2
      'U80901TG2010NPL070999', // S1
      'U72900UR2020OPC011758', // S1
      'L45101DL1979PLC009654', // S7a
    ],
  },
  {
    id: 'llpin',
    label: 'LLPINs',
    description: 'Real LLPINs, one typed without its hyphen',
    lines: ['AAA-1234', 'AAA-7497', 'ACV-9644', 'AAB-6661', 'AAA0293'],
  },
  {
    id: 'mixed',
    label: 'Mixed batch',
    description:
      'Valid, warnings, needs review, invalid, a duplicate and a CIN pasted with a label',
    lines: [
      'L17110MH1973PLC019786',
      'AAA-1234',
      'L01631KA2010PTC096843', // W1: marked listed but private (unverified example)
      'U72900TN2019PTC010035', // constructed: unresolved state code
      'U72900UK2019PTC010035', // constructed: UK instead of UR
      'X32A02KA19Y5PLC02080O', // constructed: four structural errors
      '',
      'l17110 mh1973 plc019786', // duplicate of line 1 after normalisation
      'AA-12345', // constructed: malformed LLPIN
      'L32102KA1945PLC020800,U72900GJ2007PLC105869', // two on one line
      'CIN: L17110MH1973PLC019786', // a label pasted with the CIN (embedded identifier, E1)
    ],
  },
];
