# Backend_Cotizador

Backend del cotizador del ecosistema CycloNet (nombre comercial por definir).

El negocio (tenant) configura los parámetros del cotizador, recibe las cotizaciones de sus clientes, las aprueba y las lleva a una agenda interna o externa. Hoy el cotizador vive en la landing de CycloNet con sus parámetros en Authoriza; esta app lo saca de Authoriza.

- **Authoriza:** identidad (JWT), roles y facturación del ecosistema.
- **FactoNet:** el tenant paga ahí las facturas de Authoriza.
