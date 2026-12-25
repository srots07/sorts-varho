/**
 * Some editors start programs with NODE_USE_SYSTEM_CA=1. Node then checks websites against the Windows list, which
 * fails for newer Let's Encrypt certificates (OpenStreetMap search, Open-Meteo). Node's own list is complete, so use that.
 * Certificates are still checked in full.
 */
import tls from "node:tls";

if (process.env.NODE_USE_SYSTEM_CA === "1") tls.setDefaultCACertificates(tls.getCACertificates("bundled"));
