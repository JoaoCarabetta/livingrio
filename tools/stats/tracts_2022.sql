-- Census 2022 tracts of Rio de Janeiro (municipality 3304557): boundaries, people, homes and age bands.
-- Run through Evidence (catalogue id urn:table:bdd:br_ibge_censo_2022.setor_censitario, BigQuery table
-- basedosdados.br_ibge_censo_2022.setor_censitario, mirrored by Base dos Dados from IBGE) and download
-- the result as CSV; build_stats.py reads that file. About 360 MB scanned, $0.002 on 2026-12-04.
--   v01006  residents counted in the age tables       v01031..v01041  residents aged 0-4, 5-9, 10-14,
--   15-19, 20-24, 25-29, 30-39, 40-49, 50-59, 60-69 and 70+ (IBGE suppresses these in very small tracts).
-- Geometry is simplified by 2 m; the texture it is drawn into has 20 m pixels.
SELECT id_setor_censitario, area, pessoas, domicilios, domicilios_particulares, domicilios_coletivos,
       domicilios_particulares_ocupados, media_moradores_domicilios,
       v01006, v01007, v01008, v01031, v01032, v01033, v01034, v01035, v01036, v01037, v01038, v01039, v01040, v01041,
       ST_ASTEXT(ST_SIMPLIFY(geometria, 2)) AS wkt
FROM `basedosdados.br_ibge_censo_2022.setor_censitario`
WHERE id_municipio = '3304557'
