# Ensemble Clustering Explorer

**[Open the interactive benchmark ↗](https://xuz2019.github.io/ensemble-clustering-survey-interactive-explorer/)** · [Survey](https://github.com/xuz2019/Ensemble-Clustering-Review) · [Data](https://github.com/xuz2019/Ensemble-Clustering-Review/tree/main/data)

Which ensemble clustering methods deliver the best scores for a given time budget? We compare **76 variants on the same 40 datasets**, so every method faces the same mix of easy and difficult cases.

[![Avg6 against median runtime for all 76 variants. Nine lie on the Pareto frontier.](frontier.svg)](https://xuz2019.github.io/ensemble-clustering-survey-interactive-explorer/#pareto)

**Which method leads at 100 ms?** LWGP has the highest Avg6 (**0.4755**) within that budget, with a median runtime of **38.8 ms**. At one second, AWEC-S takes the lead (**0.4822** at **939.2 ms**). [Explore the Pareto frontier →](https://xuz2019.github.io/ensemble-clustering-survey-interactive-explorer/#pareto)

**How much does tuning matter?** Across 28 tuned variants, mean Avg6 fell from **0.4595 to 0.4455** when each variant used one fixed configuration. AWEC-S moved from fourth to 23rd. [Compare hyperparameters →](https://xuz2019.github.io/ensemble-clustering-survey-interactive-explorer/#tuning)

Avg6 gives equal weight to NMI, ARI, F1, Purity, ACC and Kappa. [Runtime results](https://xuz2019.github.io/ensemble-clustering-survey-interactive-explorer/#runtime) cover 40 single-run measurements per variant. The highest-scoring variants, GTLEC and TMEC, are sensitive to sample order.
