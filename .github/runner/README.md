# Runner propio

El CI corre en una PC con Ubuntu del dueño, no en máquinas de GitHub. El runner se llama `perdura-linux-1` y usa la etiqueta `perdura-linux`.

## Seguridad

El repositorio es público, y cualquiera puede proponer un PR que pida este runner. Hay tres barreras:

1. El workflow no corre en PR de forks.
2. [guard.sh](guard.sh) vive en la PC, pertenece a root y rechaza el trabajo antes de ejecutar su código. Un fork no puede cambiarlo.
3. En GitHub, **Settings → Actions → General → Approval for running fork pull request workflows** debe estar en **Require approval for all external contributors**.

El servicio usa el usuario `ci-perdura`, sin sudo ni Docker. Solo puede escribir en su carpeta y en su home.

No apruebes workflows de forks. Si hay que probar un aporte externo, revisá el código y subilo en una rama de este repositorio.

## Instalar

Copia `install.sh` y `guard.sh` a una carpeta de la PC. Genera el token en **Settings → Actions → Runners → New self-hosted runner**, o con:

```bash
gh api -X POST repos/matiasromero/perdura/actions/runners/registration-token --jq .token
```

En la PC, dentro de esa carpeta:

```bash
sudo bash install.sh
```

El script pide el token sin mostrarlo. Las librerías de sistema de Chromium deben estar instaladas.

## Operar

```bash
systemctl status ci-runner-perdura.service
journalctl -u ci-runner-perdura.service -n 80 --no-pager
```

Con la PC apagada, los trabajos quedan en cola. Un trabajo que esperaba arranca apenas prende la PC, mientras su red todavía cambia: un test que falla porque el navegador dice `net::ERR_NETWORK_CHANGED` se prueba una vez más, después de los demás (ver el [README](../../README.md)). Si lo que falla es un paso anterior a los tests, como bajar el código o las dependencias, hay que volver a correr el trabajo.
