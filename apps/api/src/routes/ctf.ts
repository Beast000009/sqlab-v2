import type { FastifyInstance } from 'fastify';
import type { CurriculumBundle } from '../curriculum-loader.js';

// Canonical flag table — extracted from the seeded vulnerable apps.
const FLAGS: Record<string, string> = {
  'inj-or':           'FLAG{sqli_or_1_eq_1_bypass}',
  'inj-comment':      'FLAG{c0mm3nt_byp4ss}',
  'inj-union':        'FLAG{un10n_extr4ction_w1ns}',
  'inj-blind':        'FLAG{bl1nd_b00l3an_3xfil}',
  'inj-time':         'FLAG{t1m3_b4s3d_w0rks}',
  'inj-error':        'FLAG{3rr0r_b4s3d_l34k}',
  'inj-stacked':      'FLAG{st4ck3d_qu3r1es_pwn}',
  'inj-second-order': 'FLAG{s3c0nd_0rd3r_inj}',
};

export function registerCtf(app: FastifyInstance, bundle: CurriculumBundle): void {
  app.get('/api/ctf/labs', async () => {
    const labs = Object.values(bundle.injectionLabs).map((l: any) => ({
      id: l.id,
      title: l.title,
      difficulty: l.difficulty,
      target: l.target,
      target_url: l.target_url ?? null,
      objective: l.objective,
    }));
    return { labs };
  });

  app.post<{ Params: { id: string }; Body: { flag?: string } }>(
    '/api/ctf/:id/submit',
    async (req, reply) => {
      const id = req.params.id;
      const submitted = String(req.body?.flag ?? '').trim();
      const expected = FLAGS[id];
      if (!expected) return reply.code(404).send({ error: 'Lab not found' });
      const correct = submitted === expected;
      return { correct, hint: correct ? null : 'That is not the flag. Capture it from the target page first.' };
    },
  );
}
