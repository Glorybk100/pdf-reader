import { joinLines, reflow, stripFurniture } from '../engine';
import { page } from '../testFixtures';

const book = [
  page(1, [
    '# Where I Lived',
    '>I went to the woods because I wished to live deliber-',
    'ately, to front only the essential facts of life, and',
    'see if I could not learn what it had to teach.|',
    '>I did not wish to live what was not life, living is',
    'so dear; nor did I wish to practise resignation, un-',
  ]),
  page(2, [
    'less it was quite necessary. I wanted to live deep',
    'and suck out all the marrow of life.|',
    '',
    'Still we live meanly, like ants; though the fable',
    'tells us that we were long ago changed into men.|',
  ]),
  page(3, ['>Short page so the header count reaches the threshold.|']),
  page(4, ['>Another short page with one paragraph only.|']),
];

describe('joinLines', () => {
  it('repairs hyphenated words', () => {
    expect(joinLines('deliber-', 'ately, to')).toBe('deliberately, to');
  });
  it('keeps real hyphens before capitals', () => {
    expect(joinLines('Anglo-', 'Saxon')).toBe('Anglo- Saxon');
  });
  it('joins with a single space', () => {
    expect(joinLines('the  ', '  woods')).toBe('the woods');
  });
});

describe('stripFurniture', () => {
  it('drops running headers and page numbers', () => {
    const { pages, removed } = stripFurniture(book);
    expect(removed).toBe(8);
    expect(pages[0].lines.some((l) => l.text === 'WALDEN')).toBe(false);
    expect(pages[1].lines.some((l) => l.text === '2')).toBe(false);
  });
});

describe('reflow', () => {
  const { nodes, meta } = reflow(book);

  it('finds the body font size', () => {
    expect(meta.bodyFontSize).toBe(11);
    expect(meta.scanned).toBe(false);
  });

  it('detects the chapter heading', () => {
    expect(nodes[0]).toEqual({ kind: 'heading', text: 'Where I Lived', page: 1, level: 1 });
  });

  it('builds paragraphs from indents and short last lines', () => {
    const paras = nodes.filter((n) => n.kind === 'paragraph').map((n) => n.text);
    expect(paras[0]).toBe(
      'I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach.'
    );
  });

  it('continues a paragraph across pages and joins the hyphen', () => {
    const paras = nodes.filter((n) => n.kind === 'paragraph').map((n) => n.text);
    expect(paras[1]).toContain(
      'nor did I wish to practise resignation, unless it was quite necessary.'
    );
    expect(paras[1]).toMatch(/marrow of life\.$/);
  });

  it('splits on a blank-line gap', () => {
    const paras = nodes.filter((n) => n.kind === 'paragraph').map((n) => n.text);
    expect(paras[2].startsWith('Still we live meanly')).toBe(true);
  });

  it('never leaks headers or page numbers into text', () => {
    const all = nodes.map((n) => ('text' in n ? n.text : '')).join(' ');
    expect(all).not.toMatch(/WALDEN/);
  });

  it('marks image-only pages as figures', () => {
    const r = reflow([...book, { page: 5, width: 432, height: 648, lines: [], images: 1 }]);
    expect(r.nodes[r.nodes.length - 1]).toEqual({
      kind: 'figure',
      page: 5,
      label: 'Image on page 5',
    });
  });

  it('flags scans with no text layer', () => {
    const scan = [1, 2, 3].map((n) => ({ page: n, width: 400, height: 600, lines: [], images: 1 }));
    expect(reflow(scan).meta.scanned).toBe(true);
  });

  it('treats a short bold line at body size as a subheading', () => {
    const p = page(1, [
      '>Body text that runs the full width of the page and keeps on going',
      'until it ends here.|',
    ]);
    p.lines = p.lines.filter((l) => l.text !== 'WALDEN' && !/^\d+$/.test(l.text));
    p.lines.unshift({ text: 'The Pond', x: 54, y: 50, w: 60, h: 11, fontSize: 11, bold: true });
    const r = reflow([p]);
    expect(r.nodes[0]).toMatchObject({ kind: 'heading', level: 2, text: 'The Pond' });
  });

  it('does not treat a bold sentence as a heading', () => {
    const p = page(1, ['>Body text that runs the full width of the page.|']);
    p.lines = p.lines.filter((l) => l.text !== 'WALDEN' && !/^\d+$/.test(l.text));
    p.lines.unshift({
      text: 'This is emphasised.',
      x: 54,
      y: 50,
      w: 100,
      h: 11,
      fontSize: 11,
      bold: true,
    });
    expect(reflow([p]).nodes.every((n) => n.kind !== 'heading')).toBe(true);
  });
});
