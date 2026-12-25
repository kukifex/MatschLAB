/* writes the list of all sentences into the report (used by tools/stimme/korpus.py) */
import { alleSaetze } from '../js/saetze.js';
fetch('/_bericht', { method: 'POST', body: JSON.stringify({ fertig: true, saetze: await alleSaetze() }) });
