# EpidemicSim Research

A **Research-Grade SEIR Epidemiology & Public Health Strategy Game** modeling Susceptible–Exposed–Infectious–Recovered compartmental dynamics across an interconnected 10-district city network.

## Gameplay & Scientific Model
- **10-District Mobility Network**: Outbreaks spread internally via effective transmission `β` and across districts via commuter mobility edges.
- **Tactical Interventions**: Deploy **District Vaccination** drives, toggle **Lockdowns**, fund **Mask Mandates**, and expand **Contact Tracing** while managing **Public Trust** and **Response Budget**.
- **Real-Time Telemetry**: Live Canvas2D contagion network map, cumulative SEIR curves, and effective reproduction number `R(t)`.

## Verification

```bash
npm run test
npm run build
```
