# Analyse des KPI logistique — opération EXP-2026-014 (Argania Cosmétique)
# Auteur : AYMANE ROUCHDI — Apogée 24010384 — ENCG SETTAT
# Usage : Rscript scripts/analyse-kpi.R

cat("=== Tableau de bord KPI — Chaîne IA export ===\n")
cat("Opération : EXP-2026-014 | Casablanca -> Lyon | Incoterms 2020 FCA\n\n")

# --- KPI principaux ---
kpi <- data.frame(
  indicateur = c("Valeur operation (EUR)", "Poids taxable (kg)", "Cout transport (EUR)",
                 "Transit (jours)", "Retard (h)", "Valeur en douane (MAD)",
                 "Champs douaniers", "Couverture risques (%)", "Marge nette (%)",
                 "Gain de temps (%)", "Anomalies"),
  nominal = c(28800, 2331, 2501.70, 8.1, 17.8, 312480, 12, 81.3, 50.2, -86.9, 4),
  perturbe = c(28800, 2331, 2618.67, 9.5, 24.0, 312480, 10, 75.0, 48.1, -70.0, 12)
)
print(kpi)

cat("\n--- Comparateur transport (EUR) ---\n")
transport <- data.frame(mode = c("Routier groupe", "Aerien", "Maritime LCL"),
                        cout = c(2501.70, 4100, 2100))
print(transport)
cat("Ecart routier vs aerien :", round(4100 - 2501.70, 2), "EUR\n")
cat("Ecart routier vs maritime :", round(2501.70 - 2100, 2), "EUR\n")

cat("\n--- Reconciliation des couts (EUR) ---\n")
couts <- data.frame(poste = c("Transport","Assurance","Douane","Emballage","Composants","Structure"),
                    budget = c(2500, 100, 400, 247.5, 2988, 7800),
                    reel = c(2501.7, 100.8, 385, 247.5, 2988, 7800))
couts$ecart <- couts$reel - couts$budget
print(couts)
cat("Total budget :", sum(couts$budget), " | Total reel :", round(sum(couts$reel), 2), "\n")

cat("\n--- Risques ---\n")
risques <- data.frame(code = paste0("R", 1:10),
                      risque = c("Retard transport maritime","Perte totale cargaison",
                                 "Non-paiement acheteur","Non-conformite reglementaire",
                                 "Contrefacon / origine","Rupture de charge",
                                 "Variation de change","Defaut etiquetage",
                                 "Greve / blocage portuaire","Defaut documentation"),
                      prob = c(2,1,2,2,3,2,2,1,2,2),
                      impact = c(4,5,5,4,3,3,2,3,4,4))
risques$crit <- risques$prob * risques$impact
print(risques)
cat("Couverture nominale :", 81.3, "% | Exposition :", 20160, "EUR\n")

# --- Graphiques ---
out_dir <- "docs/images"
if (!dir.exists(out_dir)) dir.create(out_dir, recursive = TRUE)

png(file.path(out_dir, "kpi-transport-r.png"), width = 800, height = 500)
barplot(transport$cout, names.arg = transport$mode, col = c("#742774","#d83b01","#0e9f6e"),
        main = "Comparateur transport (EUR)", ylab = "Cout (EUR)", border = NA)
dev.off()

png(file.path(out_dir, "kpi-couts-r.png"), width = 800, height = 500)
barplot(rbind(couts$budget, couts$reel), beside = TRUE,
        names.arg = couts$poste, col = c("#c8c6c4","#742774"),
        main = "Reconciliation des couts (EUR)", ylab = "EUR", border = NA,
        legend.text = c("Budgete","Reel"), args.legend = list(x = "topright"))
dev.off()

png(file.path(out_dir, "kpi-risques-r.png"), width = 600, height = 500)
pie(c(81.3, 18.7), labels = c("Couvert 81.3%", "Expose 18.7%"),
    col = c("#0e9f6e","#e02424"), main = "Couverture des risques")
dev.off()

cat("\nGraphiques generes dans", out_dir, "\n")
cat("Analyse terminee.\n")
