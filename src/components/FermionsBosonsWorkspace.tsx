import {
  INTERACTION_DIAGRAMS,
  STANDARD_MODEL_ZOO,
  type StandardModelParticle,
} from '../simulation/calculations/standardModelParticleData';
import { useParticleClassificationStore } from '../state/particleClassificationStore';

function ParticleCardButton({
  particle,
  selected,
  onSelect,
}: {
  particle: StandardModelParticle;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`rounded-md border p-2 text-left transition ${
        selected
          ? 'border-sky-400/80 bg-sky-500/20'
          : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
      }`}
    >
      <div className="flex items-center justify-between font-mono">
        <span className="text-sm font-bold text-sky-300">{particle.symbol}</span>
        <span className="text-[9px] text-slate-400">s={particle.spin}</span>
      </div>
      <div className="mt-0.5 text-[11px] font-medium text-slate-200">{particle.name}</div>
      <div className="font-mono text-[9px] text-emerald-300">q={particle.electricCharge}</div>
    </button>
  );
}

export function FermionsBosonsWorkspace() {
  const {
    activeSection,
    selectedParticleId,
    selectedInteractionId,
    setActiveSection,
    selectParticle,
    selectInteraction,
    getSelectedParticle,
  } = useParticleClassificationStore();

  const selected = getSelectedParticle();
  const quarks = STANDARD_MODEL_ZOO.filter((p) => p.subfamily === 'quark');
  const leptons = STANDARD_MODEL_ZOO.filter((p) => p.subfamily === 'lepton');
  const gaugeBosons = STANDARD_MODEL_ZOO.filter((p) => p.subfamily === 'gauge-boson');
  const higgs = STANDARD_MODEL_ZOO.find((p) => p.id === 'higgs')!;

  return (
    <div className="lab-scroll flex h-full w-full flex-col overflow-y-auto bg-[#03050a] px-4 pb-24 pt-3 space-y-3">
      {/* Title + Subsection Tabs */}
      <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-300">
              THE PARTICLE ZOO — FERMIONS, BOSONS, AND THE STANDARD MODEL
            </h2>
            <p className="text-[11px] text-slate-400">
              Schematic Standard Model explorer (particles are quantum field excitations, not literal solid spheres)
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSection('fermions')}
              className={`rounded border px-2.5 py-1 font-mono text-[10px] ${
                activeSection === 'fermions'
                  ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-900/70 text-slate-300'
              }`}
            >
              A. Fermions
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('bosons')}
              className={`rounded border px-2.5 py-1 font-mono text-[10px] ${
                activeSection === 'bosons'
                  ? 'border-pink-400/70 bg-pink-500/20 text-pink-200'
                  : 'border-slate-700 bg-slate-900/70 text-slate-300'
              }`}
            >
              B. Bosons
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('comparison')}
              className={`rounded border px-2.5 py-1 font-mono text-[10px] ${
                activeSection === 'comparison'
                  ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 bg-slate-900/70 text-slate-300'
              }`}
            >
              Fermions vs. Bosons
            </button>
          </div>
        </div>
      </section>

      {/* Main Content + Selected Particle Detail */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {activeSection === 'fermions' && (
            <>
              <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
                  Diagram 1 — Quark Family (Half-Integer Spin 1/2, Fermi–Dirac, Strong Force)
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {quarks.map((q) => (
                    <ParticleCardButton
                      key={q.id}
                      particle={q}
                      selected={selectedParticleId === q.id}
                      onSelect={() => selectParticle(q.id)}
                    />
                  ))}
                </div>
              </section>

              <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                  Diagram 2 — Lepton Family (No Strong Force)
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {leptons.map((l) => (
                    <ParticleCardButton
                      key={l.id}
                      particle={l}
                      selected={selectedParticleId === l.id}
                      onSelect={() => selectParticle(l.id)}
                    />
                  ))}
                </div>
              </section>

              <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
                <div className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
                  Diagram 3 — Three Generations of Matter
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
                  {[1, 2, 3].map((gen) => (
                    <div key={gen} className="rounded border border-slate-800 bg-slate-950/70 p-2">
                      <div className="text-sky-300 font-semibold">Gen {gen}</div>
                      <div className="mt-1 space-y-0.5 text-slate-300">
                        {STANDARD_MODEL_ZOO.filter((p) => p.generation === gen).map((p) => (
                          <div key={p.id}>{p.symbol} ({p.name})</div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400">
                  Generation I (u, d, e⁻, ν_e) forms stable ordinary matter; heavier Generation II &amp; III particles generally decay into lighter Generation I states.
                </p>
              </section>
            </>
          )}

          {activeSection === 'bosons' && (
            <>
              <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-pink-300">
                  Diagram 1 — Gauge Bosons (Integer Spin 1, Bose–Einstein)
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {gaugeBosons.map((b) => (
                    <ParticleCardButton
                      key={b.id}
                      particle={b}
                      selected={selectedParticleId === b.id}
                      onSelect={() => selectParticle(b.id)}
                    />
                  ))}
                </div>
              </section>

              <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
                <div className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
                  Diagram 2 — Higgs Boson &amp; Higgs Field (Spin 0)
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <ParticleCardButton
                    particle={higgs}
                    selected={selectedParticleId === higgs.id}
                    onSelect={() => selectParticle(higgs.id)}
                  />
                  <div className="sm:col-span-2 rounded border border-slate-800 bg-slate-950/70 p-2 text-[11px] text-slate-300 space-y-1">
                    <div>
                      The <span className="text-pink-300">Higgs field</span> permeates space with a nonzero vacuum expectation value (v ≈ 246 GeV); the <span className="text-sky-300">Higgs boson (H⁰)</span> is its quantum excitation.
                    </div>
                    <div className="text-slate-400">
                      Note: Higgs couplings give mass to W±, Z⁰, and elementary fermions, while ~99% of proton/neutron mass comes from QCD strong-binding energy.
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
                <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                  Diagram 3 — Schematic Interaction Diagrams (Educational Illustrations)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {INTERACTION_DIAGRAMS.map((diag) => (
                    <button
                      key={diag.id}
                      type="button"
                      onClick={() => selectInteraction(diag.id)}
                      className={`rounded border px-2 py-1 font-mono text-[10px] ${
                        selectedInteractionId === diag.id
                          ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                          : 'border-slate-700 bg-slate-900 text-slate-300'
                      }`}
                    >
                      {diag.title}
                    </button>
                  ))}
                </div>
                {(() => {
                  const d =
                    INTERACTION_DIAGRAMS.find((x) => x.id === selectedInteractionId) ??
                    INTERACTION_DIAGRAMS[0];
                  return (
                    <div className="rounded border border-slate-800 bg-slate-950/70 p-2.5 space-y-1">
                      <div className="font-mono text-xs text-sky-300">{d.vertices}</div>
                      <p className="text-[11px] text-slate-300">{d.summary}</p>
                      <p className="text-[10px] text-slate-500">
                        Gravity is not incorporated into the Standard Model; the hypothetical graviton is not an established Standard Model particle.
                      </p>
                    </div>
                  );
                })()}
              </section>
            </>
          )}

          {activeSection === 'comparison' && (
            <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
              <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                Fermions vs. Bosons Comparison
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left font-mono text-[10px]">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-1.5 pr-3">Property</th>
                      <th className="py-1.5 pr-3 text-sky-300">Fermions</th>
                      <th className="py-1.5 text-pink-300">Bosons</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-slate-300">
                    <tr><td className="py-1.5 pr-3 text-slate-400">Spin</td><td className="pr-3">Half-integer (1/2)</td><td>Integer (0, 1)</td></tr>
                    <tr><td className="py-1.5 pr-3 text-slate-400">Statistics</td><td className="pr-3">Fermi–Dirac (Pauli exclusion)</td><td>Bose–Einstein (can share states)</td></tr>
                    <tr><td className="py-1.5 pr-3 text-slate-400">Typical Role</td><td className="pr-3">Matter constituents</td><td>Force mediators &amp; scalar Higgs</td></tr>
                    <tr><td className="py-1.5 pr-3 text-slate-400">Examples</td><td className="pr-3">u, d, e⁻, μ⁻, ν_e</td><td>γ, g, W±, Z⁰, H⁰</td></tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>

        {/* Selected Particle Details Panel */}
        <section className="rounded-lg border border-slate-800/90 bg-[#060a14]/90 p-3 space-y-2 text-xs">
          <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300">
            Selected Particle Inspector
          </div>
          <div className="rounded border border-slate-800 bg-slate-950/70 p-3 space-y-1.5">
            <div className="flex items-baseline justify-between">
              <span className="text-base font-bold text-slate-100">{selected.name}</span>
              <span className="font-mono text-base font-bold text-sky-300">{selected.symbol}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
              <div><span className="text-slate-400">Class: </span><span className="text-slate-200">{selected.group} ({selected.subfamily})</span></div>
              <div><span className="text-slate-400">Spin: </span><span className="text-slate-200">{selected.spin}</span></div>
              <div><span className="text-slate-400">Charge: </span><span className="text-emerald-300">{selected.electricCharge}</span></div>
              <div><span className="text-slate-400">Generation: </span><span className="text-amber-300">{selected.generation ?? 'N/A (Boson)'}</span></div>
              <div className="col-span-2"><span className="text-slate-400">Rest Mass: </span><span className="text-pink-300">{selected.restMassDisplay}</span></div>
              <div className="col-span-2"><span className="text-slate-400">Statistics: </span><span className="text-slate-200">{selected.statistics}</span></div>
            </div>
            <p className="pt-1 text-[11px] leading-relaxed text-slate-300">{selected.roleDescription}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
