/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Fonctions utilitaires de la page résultats, extraites sans modification de l'ancienne page :
 * abréviation des noms de délégués, agrégation par collège d'un établissement, export PDF admin.
 */
import { toast } from 'sonner';
import { isProfessionalElection, getRegisteredVotersLabel } from '@/utils/electionCalculations';
import { getNormalizedCollegeLabel, type CollegeDetailRow, type ElectionResults } from './loadElectionResults';

export const abbreviateName = (fullName: string): string => {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  // Format stocké : NOM Prénom (nom de famille en majuscules en premier)
  // Les mots entièrement en majuscules = nom de famille → affichés en entier
  // Les mots en casse mixte = prénom → réduits à l'initiale
  const isAllUpper = (s: string) => s.length > 1 && s === s.toUpperCase() && /[A-ZÀÂÄÉÈÊËÎÏÔÙÛÜÇ]/.test(s);
  let i = 0;
  while (i < parts.length - 1 && isAllUpper(parts[i])) i++;
  if (i === 0) {
    // Aucun mot en majuscules : premier mot = nom, reste = prénom
    return `${parts[0]} ${parts.slice(1).map(p => p.charAt(0).toUpperCase() + '.').join(' ')}`;
  }
  const lastName = parts.slice(0, i).join(' ');
  const firstInitials = parts.slice(i).map(p => p.charAt(0).toUpperCase() + '.').join(' ');
  return `${lastName} ${firstInitials}`;
};

export const buildProCollegeTableRows = (bureaux: any[], bureauSeatsMap: Map<string, number>, centerId?: string) => {
  const collegeMap = new Map<string, {
    collegeName: string;
    college_type_key: string;
    total_registered: number;
    total_voters: number;
    total_expressed_votes: number;
    quorum_failed: boolean;
    is_second_tour: boolean;
    syndicats: Map<string, { syndicat: string; seats: number; votes: number; tiebreakType: 'anciennete' | 'age' | null }>;
  }>();

  bureaux.forEach((b: any) => {
    const collegeName = getNormalizedCollegeLabel(b.college_type || b.bureau_name);
    const collegeTypeKey = b.college_type || '';
    if (!collegeMap.has(collegeName)) {
      collegeMap.set(collegeName, {
        collegeName,
        college_type_key: collegeTypeKey,
        total_registered: 0,
        total_voters: 0,
        total_expressed_votes: 0,
        quorum_failed: false,
        is_second_tour: false,
        syndicats: new Map()
      });
    }
    const entry = collegeMap.get(collegeName)!;
    // Stats affichage : tous les bureaux (y compris quorum non atteint)
    entry.total_registered += Number(b.total_registered) || 0;
    entry.total_voters += Number(b.total_voters) || 0;
    entry.total_expressed_votes += Number(b.total_expressed_votes) || 0;
    if (b.quorum_failed) entry.quorum_failed = true;
    if (b.is_second_tour) entry.is_second_tour = true;

    // Syndicats : tous les bureaux (sièges = 0 pour quorum non atteint, déjà géré à la source)
    if (b.syndicats) {
      b.syndicats.forEach((s: any) => {
        if (!entry.syndicats.has(s.syndicatName)) {
          entry.syndicats.set(s.syndicatName, { syndicat: s.syndicatName, seats: 0, votes: 0, tiebreakType: null });
        }
        const sEntry = entry.syndicats.get(s.syndicatName)!;
        sEntry.seats += Number(s.seats) || 0;
        sEntry.votes += Number(s.votes) || 0;
        if (s.tiebreakType) sEntry.tiebreakType = s.tiebreakType;
      });
    }
  });

  return Array.from(collegeMap.values()).map(c => ({
    ...c,
    seatsInLice: centerId && c.college_type_key
      ? bureauSeatsMap.get(`${centerId}_${c.college_type_key}`) || 0
      : 0,
    syndicats: Array.from(c.syndicats.values()).sort((a, b) => b.votes - a.votes)
  })).sort((a, b) => a.collegeName.localeCompare(b.collegeName));
};

export interface ExportResultsCtx {
  results: ElectionResults | null;
  centerRows: any[];
  bureauRows: any[];
  collegeDetailRows: CollegeDetailRow[];
  totalSeats: number;
  bureauSeatsMap: Map<string, number>;
}

/** Export PDF des résultats (admin) — code repris tel quel de l'ancienne page résultats. */
export const exportResultsPdf = async (ctx: ExportResultsCtx) => {
  const { results, centerRows, bureauRows, collegeDetailRows, totalSeats, bureauSeatsMap } = ctx;
  const isProResults = isProfessionalElection(results?.election?.type);
  const electorsLabel = getRegisteredVotersLabel(results?.election?.type);
  const getProCollegeTableRows = (bureaux: any[], centerId?: string) => buildProCollegeTableRows(bureaux, bureauSeatsMap, centerId);
  const buildExportFilename = () => {
    const slug = (results?.election?.title || 'election')
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    return `resultats_${slug}_${new Date().toISOString().split('T')[0]}`;
  };

  try {
    const jsPDF = (await import('jspdf')).default;
    const autoTable = (await import('jspdf-autotable')).default;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const election = results?.election;
    const PAGE_W = 297;
    const MARGIN = 14;

    // toLocaleString('fr-FR') sépare les milliers par une espace insécable fine (U+202F),
    // que la police Helvetica de jsPDF affiche comme "/" — on la remplace par une espace normale
    const fmtNum = (n: number) => n.toLocaleString('fr-FR').replace(/[  ]/g, ' ');

    const fmtPct = (n: number | null) => (n === null ? '-' : `${n.toFixed(2)} %`);

    const drawHeader = (subtitle: string) => {
      doc.setFillColor(30, 64, 175);
      doc.rect(0, 0, PAGE_W, 16, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(`Résultats officiels — ${election?.title || 'Élection'}`, MARGIN, 10);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(subtitle, PAGE_W - MARGIN, 10, { align: 'right' });
    };

    const drawSectionTitle = (title: string, y: number, colors?: { fill: [number, number, number]; text: [number, number, number] }) => {
      const [fr, fg, fb] = colors?.fill ?? [219, 234, 254];
      const [tr, tg, tb] = colors?.text ?? [30, 64, 175];
      doc.setFillColor(fr, fg, fb);
      doc.rect(MARGIN, y, PAGE_W - MARGIN * 2, 7, 'F');
      doc.setTextColor(tr, tg, tb);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text(title, MARGIN + 2, y + 5);
      return y + 10;
    };

    const tableTheme = {
      styles: { fontSize: 8.5, cellPadding: 2 },
      headStyles: { fillColor: [30, 64, 175] as [number, number, number], textColor: 255, fontStyle: 'bold' as const },
      alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
      margin: { left: MARGIN, right: MARGIN, top: 18 },
    };

    // ── Palettes alternatives pour les tableaux "2nd tour" / collèges invalidés ──
    const GRAY_THEME = {
      sectionFill: [226, 232, 240] as [number, number, number],
      sectionText: [71, 85, 105] as [number, number, number],
      headFill: [100, 116, 139] as [number, number, number],
    };
    const BORDEAUX_THEME = {
      sectionFill: [127, 29, 29] as [number, number, number],
      sectionText: [255, 255, 255] as [number, number, number],
      headFill: [127, 29, 29] as [number, number, number],
      headText: [255, 255, 255] as [number, number, number],
      bodyFill: [254, 226, 226] as [number, number, number],
      bodyText: [0, 0, 0] as [number, number, number],
      footFill: [220, 38, 38] as [number, number, number],
      footText: [255, 255, 255] as [number, number, number],
    };

    // ── Pré-calcul : voix par syndicat dans les collèges en 2nd tour (résultats invalidés) ──
    const secondTourSyndicatVotesGlobal = new Map<string, number>();
    if (isProResults) {
      centerRows.forEach(c => {
        const centerBureaux = bureauRows.filter((b: any) => b.center_id === c.center_id);
        const collegeRows = getProCollegeTableRows(centerBureaux, String(c.center_id || ''));
        collegeRows.filter((r: any) => r.is_second_tour).forEach((r: any) => {
          r.syndicats.forEach((s: any) => {
            secondTourSyndicatVotesGlobal.set(s.syndicat, (secondTourSyndicatVotesGlobal.get(s.syndicat) || 0) + (s.votes || 0));
          });
        });
      });
    }

    // ── Page 1 : en-tête + statistiques + résultats globaux ──
    drawHeader("Vue d'ensemble");

    doc.setTextColor(80, 80, 80);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    const metaLine = [
      election?.type,
      election?.status,
      election?.election_date ? new Date(election.election_date).toLocaleDateString('fr-FR') : '',
      election?.localisation,
      `Exporté le ${new Date().toLocaleDateString('fr-FR')}`,
    ].filter(Boolean).join('  •  ');
    doc.text(metaLine, MARGIN, 22);

    const totalRegistered = results?.total_voters_election || 0;
    const totalVoters = centerRows.reduce((s, c) => s + (Number(c.total_voters) || 0), 0);
    const totalNull = centerRows.reduce((s, c) => s + (Number(c.total_null_votes) || 0), 0);
    const totalExpressed = results?.total_votes_cast || 0;
    const participation = results?.participation_rate || 0;
    const abstention = 100 - participation;

    const statBoxes = [
      { label: electorsLabel || 'Inscrits', value: fmtNum(totalRegistered) },
      { label: 'Votants', value: fmtNum(totalVoters) },
      { label: 'Suffrages exprimés', value: fmtNum(totalExpressed) },
      { label: 'Bulletins nuls', value: fmtNum(totalNull) },
      { label: 'Participation', value: `${participation.toFixed(2)} %` },
      { label: 'Abstention', value: `${abstention.toFixed(2)} %` },
    ];

    const boxGap = 3;
    const boxW = (PAGE_W - MARGIN * 2 - boxGap * (statBoxes.length - 1)) / statBoxes.length;
    const boxY = 27;
    statBoxes.forEach((s, i) => {
      const bx = MARGIN + i * (boxW + boxGap);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(bx, boxY, boxW, 14, 1.5, 1.5, 'FD');
      doc.setTextColor(30, 64, 175);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(s.value, bx + boxW / 2, boxY + 6.5, { align: 'center' });
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'normal');
      doc.text(s.label, bx + boxW / 2, boxY + 11.5, { align: 'center' });
    });

    const globalSectionY = drawSectionTitle(
      isProResults ? 'Résultats globaux par syndicat (Validés)' : 'Résultats globaux par candidat',
      boxY + 18
    );

    const globalHeaders = isProResults
      ? ['Rang', 'Syndicat', 'Voix', '% des voix', 'Sièges']
      : ['Rang', 'Candidat', 'Parti / Liste', 'Voix', '% des voix'];

    const globalBody = (results?.candidates || []).map(c =>
      isProResults
        ? [c.rank > 0 ? `#${c.rank}` : '—', c.party_name, fmtNum(c.total_votes), `${c.percentage.toFixed(2)} %`, c.seats ?? '—']
        : [c.rank > 0 ? `#${c.rank}` : '—', c.candidate_name, c.party_name, fmtNum(c.total_votes), `${c.percentage.toFixed(2)} %`]
    );

    const globalTotalVotes = (results?.candidates || []).reduce((s, c) => s + (c.total_votes || 0), 0);
    const globalTotalSeats = (results?.candidates || []).reduce((s, c) => s + (c.seats || 0), 0);
    const globalFootRow = isProResults
      ? ['', 'TOTAL', fmtNum(globalTotalVotes), globalTotalVotes > 0 ? '100 %' : '-', globalTotalSeats]
      : ['', 'TOTAL', '', fmtNum(globalTotalVotes), globalTotalVotes > 0 ? '100 %' : '-'];

    // @ts-ignore
    autoTable(doc, {
      ...tableTheme,
      head: [globalHeaders],
      body: globalBody,
      foot: [globalFootRow],
      footStyles: { fillColor: [219, 234, 254], textColor: [30, 64, 175], fontStyle: 'bold' },
      startY: globalSectionY,
      columnStyles: { 0: { halign: 'center', cellWidth: 14 } },
      didDrawPage: () => drawHeader("Vue d'ensemble"),
    });

    // ── Résultats globaux par syndicat (Invalidés, 2nd tour) ──
    if (isProResults && secondTourSyndicatVotesGlobal.size > 0) {
      const secondTourEntries = Array.from(secondTourSyndicatVotesGlobal.entries())
        .filter(([, votes]) => votes > 0)
        .sort((a, b) => b[1] - a[1]);

      if (secondTourEntries.length > 0) {
        const secondTourTotalVotes = secondTourEntries.reduce((s, [, v]) => s + v, 0);

        const secondTourY = drawSectionTitle(
          'Résultats globaux par syndicat (Invalidés, 2nd tour)',
          (doc as any).lastAutoTable.finalY + 8,
          { fill: GRAY_THEME.sectionFill, text: GRAY_THEME.sectionText }
        );

        const secondTourBody = secondTourEntries.map(([name, votes]) => [
          '—',
          name,
          fmtNum(votes),
          secondTourTotalVotes > 0 ? `${(votes / secondTourTotalVotes * 100).toFixed(2)} %` : '-',
          '—',
        ]);

        // @ts-ignore
        autoTable(doc, {
          ...tableTheme,
          head: [globalHeaders],
          body: secondTourBody,
          headStyles: { fillColor: GRAY_THEME.headFill, textColor: 255, fontStyle: 'bold' as const },
          startY: secondTourY,
          columnStyles: { 0: { halign: 'center', cellWidth: 14 } },
          didDrawPage: () => drawHeader("Vue d'ensemble"),
        });
      }
    }

    // ── Résultats par collège (élections professionnelles) ──
    if (isProResults && collegeDetailRows.length > 0) {
      doc.addPage();
      drawHeader('Résultats par collège');
      const collegeY = drawSectionTitle('Résultats par collège', 22);

      const byCollege = new Map<string, CollegeDetailRow[]>();
      collegeDetailRows.forEach(row => {
        if (!byCollege.has(row.collegeName)) byCollege.set(row.collegeName, []);
        byCollege.get(row.collegeName)!.push(row);
      });

      // Le collège est isolé dans sa propre colonne (fusionnée sur ses lignes via rowSpan)
      // pour qu'il ne soit jamais confondu avec un nom de syndicat.
      const collegeBody: any[] = [];
      const collegeSeparatorRows = new Set<number>();
      byCollege.forEach((rows, collegeName) => {
        rows.forEach((r, idx) => {
          const row: any[] = [];
          if (idx === 0) {
            row.push({
              content: collegeName,
              rowSpan: rows.length + 1,
              styles: { valign: 'middle' as const, fontStyle: 'bold', fillColor: [241, 245, 249] as [number,number,number], textColor: [30, 64, 175] as [number,number,number] },
            });
          }
          row.push(r.syndicatName, fmtNum(r.votes), r.seats);
          collegeBody.push(row);
        });
        const totalVotes = rows.reduce((s, r) => s + (r.votes || 0), 0);
        const totalSeats = rows.reduce((s, r) => s + (r.seats || 0), 0);
        collegeBody.push([
          { content: 'TOTAL', styles: { fontStyle: 'bold' } },
          { content: fmtNum(totalVotes), styles: { fontStyle: 'bold' } },
          { content: totalSeats, styles: { fontStyle: 'bold' } },
        ]);
        collegeSeparatorRows.add(collegeBody.length - 1);
      });

      // Largeurs fixes pour les 4 colonnes : la colonne Syndicat n'absorbe plus
      // tout l'espace restant, ce qui garde Voix/Sièges bien alignés sous leur en-tête.
      const collegeColWidths = { college: 38, syndicat: 60, voix: 38, sieges: 28 };
      const collegeTableWidth = collegeColWidths.college + collegeColWidths.syndicat + collegeColWidths.voix + collegeColWidths.sieges;
      const collegeMargin = (PAGE_W - collegeTableWidth) / 2;

      // @ts-ignore
      autoTable(doc, {
        ...tableTheme,
        margin: { ...tableTheme.margin, left: collegeMargin, right: collegeMargin },
        head: [[
          'Collège',
          'Syndicat',
          { content: 'Voix', styles: { halign: 'right' } },
          { content: 'Sièges', styles: { halign: 'center' } },
        ]],
        body: collegeBody,
        startY: collegeY,
        columnStyles: {
          0: { cellWidth: collegeColWidths.college },
          1: { cellWidth: collegeColWidths.syndicat },
          2: { halign: 'right', cellWidth: collegeColWidths.voix },
          3: { halign: 'center', cellWidth: collegeColWidths.sieges },
        },
        // Ligne de séparation pleine largeur après le TOTAL de chaque collège,
        // pour bien distinguer les collèges entre eux.
        didDrawCell: (data: any) => {
          if (data.section === 'body' && data.column.index === 3 && collegeSeparatorRows.has(data.row.index)) {
            const y = data.cell.y + data.cell.height;
            doc.setDrawColor(30, 64, 175);
            doc.setLineWidth(0.4);
            doc.line(collegeMargin, y, collegeMargin + collegeTableWidth, y);
            doc.setDrawColor(0, 0, 0);
            doc.setLineWidth(0.2);
          }
        },
        didDrawPage: () => drawHeader('Résultats par collège'),
      });
    }

    // ── Résultats par établissement ──
    if (centerRows.length > 0) {
      const sortedCenters = [...centerRows].sort((a, b) => (a.center_name || '').localeCompare(b.center_name || ''));

      if (isProResults && collegeDetailRows.length > 0) {
        // Tableau croisé par établissement : syndicats en lignes, collèges (Voix | Sièges | % Abst.) en colonnes
        const CANONICAL_COLLEGES = ['Encadrement', 'Cadre', 'Maîtrise', 'Exécution'];
        const presentColleges = new Set<string>();
        collegeDetailRows.forEach(r => presentColleges.add(r.collegeName));
        const collegeOrder = [
          ...CANONICAL_COLLEGES.filter(c => presentColleges.has(c)),
          ...Array.from(presentColleges).filter(c => !CANONICAL_COLLEGES.includes(c)),
        ];

        const allSyndicats = (results?.candidates || [])
          .map(c => c.party_name || c.candidate_name)
          .filter((v, i, arr): v is string => !!v && arr.indexOf(v) === i);

        const subHeaders = ['Voix', 'Sièges', '% Abst.'];

        // Plusieurs tableaux établissement par page (économie de pages) :
        // une nouvelle page n'est ajoutée que si le bloc suivant ne tient plus.
        const CONTENT_BOTTOM = 195;
        doc.addPage();
        drawHeader('Résultats par établissement');
        let currentY = 22;

        sortedCenters.forEach(center => {
          const centerBureaux = bureauRows.filter((b: any) => b.center_id === center.center_id);
          const collegeRows = getProCollegeTableRows(centerBureaux, String(center.center_id || ''));
          const collegeRowByName = new Map(collegeRows.map((r: any) => [r.collegeName, r]));

          // Indices des colonnes (Voix/Sièges/% Abst.) appartenant à un collège en 2nd tour
          // (résultats invalidés) — seules ces colonnes sont mises en rouge bordeaux,
          // les autres collèges du même établissement gardent le thème par défaut.
          const invalidatedColIndices = new Set<number>();
          collegeOrder.forEach((c, i) => {
            if (collegeRowByName.get(c)?.is_second_tour) {
              const base = 1 + i * 3;
              invalidatedColIndices.add(base);
              invalidatedColIndices.add(base + 1);
              invalidatedColIndices.add(base + 2);
            }
          });

          const head = [
            [
              { content: 'Syndicat', rowSpan: 2, styles: { valign: 'middle' as const } },
              ...collegeOrder.map(c => ({ content: c, colSpan: 3, styles: { halign: 'center' as const } })),
              { content: 'Global établissement', colSpan: 3, styles: { halign: 'center' as const, fillColor: [22, 101, 52] as [number, number, number] } },
            ],
            [
              ...collegeOrder.flatMap(() => subHeaders),
              ...subHeaders,
            ],
          ];

          const etabAbst = (center.total_registered || 0) > 0
            ? 100 - ((center.total_voters || 0) / center.total_registered * 100)
            : null;
          const etabTotalSeats = collegeRows.reduce((s: number, r: any) => s + (r.seatsInLice || 0), 0);

          // Le taux d'abstention n'est renseigné qu'à la ligne GLOBAL, pas par syndicat
          const body = allSyndicats.map(syndicatName => {
            const row: any[] = [syndicatName];
            let globalVotes = 0;
            let globalSeats = 0;
            collegeRows.forEach((cRow: any) => {
              const s = cRow.syndicats.find((x: any) => x.syndicat === syndicatName);
              globalVotes += s?.votes || 0;
              globalSeats += s?.seats || 0;
            });
            collegeOrder.forEach(collegeName => {
              const cRow: any = collegeRowByName.get(collegeName);
              if (!cRow) {
                row.push('-', '-', '');
                return;
              }
              const s = cRow.syndicats.find((x: any) => x.syndicat === syndicatName);
              const votes = s?.votes || 0;
              const seats = s?.seats || 0;
              row.push(fmtNum(votes), seats || '-', '');
            });
            row.push(fmtNum(globalVotes), globalSeats || '-', '');
            return row;
          });

          const totalRow: any[] = ['GLOBAL'];
          collegeOrder.forEach(collegeName => {
            const cRow: any = collegeRowByName.get(collegeName);
            if (!cRow) { totalRow.push('-', '-', '-'); return; }
            const abst = (cRow.total_registered || 0) > 0
              ? 100 - ((cRow.total_voters || 0) / cRow.total_registered * 100)
              : null;
            totalRow.push(fmtNum(cRow.total_expressed_votes || 0), cRow.seatsInLice || '-', fmtPct(abst));
          });
          totalRow.push(fmtNum(center.total_expressed_votes || 0), etabTotalSeats || '-', fmtPct(etabAbst));

          // Estimation de la hauteur du bloc (titre + entêtes + lignes + total) pour décider
          // s'il faut passer à la page suivante avant de dessiner ce tableau.
          const estimatedRows = 2 + body.length + 1;
          const estimatedHeight = 10 + estimatedRows * 5 + 4;
          if (currentY + estimatedHeight > CONTENT_BOTTOM) {
            doc.addPage();
            drawHeader('Résultats par établissement');
            currentY = 22;
          }

          const y = drawSectionTitle(center.center_name || 'Établissement', currentY);

          // @ts-ignore
          autoTable(doc, {
            ...tableTheme,
            styles: { ...tableTheme.styles, fontSize: 7, cellPadding: 1.5 },
            head,
            body,
            foot: [totalRow],
            footStyles: { fillColor: [219, 234, 254], textColor: [30, 64, 175], fontStyle: 'bold' },
            startY: y,
            columnStyles: { 0: { cellWidth: 32, fontStyle: 'bold' } },
            // Met en rouge bordeaux uniquement les colonnes du/des collège(s) en 2nd tour
            didParseCell: (data: any) => {
              if (!invalidatedColIndices.has(data.column.index)) return;
              if (data.section === 'head') {
                data.cell.styles.fillColor = BORDEAUX_THEME.headFill;
                data.cell.styles.textColor = BORDEAUX_THEME.headText;
              } else if (data.section === 'body') {
                data.cell.styles.fillColor = BORDEAUX_THEME.bodyFill;
                data.cell.styles.textColor = BORDEAUX_THEME.bodyText;
              } else if (data.section === 'foot') {
                data.cell.styles.fillColor = BORDEAUX_THEME.footFill;
                data.cell.styles.textColor = BORDEAUX_THEME.footText;
              }
            },
            didDrawPage: () => drawHeader('Résultats par établissement'),
          });

          currentY = (doc as any).lastAutoTable.finalY + 6;
        });
      } else {
        doc.addPage();
        drawHeader('Résultats par établissement');
        const centerY = drawSectionTitle('Résultats par établissement', 22);

        const centerHeaders = ['Établissement', electorsLabel || 'Inscrits', 'Votants', 'Exprimés', 'Nuls', 'Participation'];
        const centerBody = sortedCenters.map(c => [
          c.center_name || '',
          fmtNum(c.total_registered || 0),
          fmtNum(c.total_voters || 0),
          fmtNum(c.total_expressed_votes || 0),
          fmtNum(c.total_null_votes || 0),
          `${(c.participation_pct || 0).toFixed(2)} %`,
        ]);

        const totalRegisteredAll = sortedCenters.reduce((s, c) => s + (c.total_registered || 0), 0);
        const totalVotersAll = sortedCenters.reduce((s, c) => s + (c.total_voters || 0), 0);
        const totalExpressedAll = sortedCenters.reduce((s, c) => s + (c.total_expressed_votes || 0), 0);
        const totalNullAll = sortedCenters.reduce((s, c) => s + (c.total_null_votes || 0), 0);
        const participationAll = totalRegisteredAll > 0 ? (totalVotersAll / totalRegisteredAll) * 100 : 0;

        // @ts-ignore
        autoTable(doc, {
          ...tableTheme,
          head: [centerHeaders],
          body: centerBody,
          foot: [[
            'TOTAL',
            fmtNum(totalRegisteredAll),
            fmtNum(totalVotersAll),
            fmtNum(totalExpressedAll),
            fmtNum(totalNullAll),
            `${participationAll.toFixed(2)} %`,
          ]],
          footStyles: { fillColor: [219, 234, 254], textColor: [30, 64, 175], fontStyle: 'bold' },
          startY: centerY,
          columnStyles: {
            1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' },
            4: { halign: 'right' }, 5: { halign: 'right' },
          },
          didDrawPage: () => drawHeader('Résultats par établissement'),
        });
      }
    }

    // ── Page de signatures (dernière page) ──
    if (isProResults) {
      doc.addPage();
      drawHeader('Signatures');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);

      const leftItems = ['Président de la Commission Technique Bipartite', 'Rapporteur(s)'];
      const rightItems = ['SAEEG', 'SYNTEE+', 'SYPEG', 'SYTSEEG'];
      const leftX = MARGIN + 10;
      const rightX = PAGE_W - MARGIN - 90;
      const startY = 50;
      const blockH = 45;

      leftItems.forEach((label, i) => doc.text(label, leftX, startY + i * blockH));
      rightItems.forEach((label, i) => doc.text(label, rightX, startY + i * blockH));
    }

    // Pagination
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(7.5);
      doc.setTextColor(150, 150, 150);
      doc.setFont('helvetica', 'normal');
      doc.text(`Page ${i} / ${pageCount}`, PAGE_W - MARGIN, 205, { align: 'right' });
      doc.text("o'Hitu — Plateforme de gestion électorale", MARGIN, 205);
    }

    doc.save(`${buildExportFilename()}.pdf`);
  } catch (e) {
    console.error('Export PDF:', e);
    toast.error('Erreur lors de la génération du PDF');
  }
};
