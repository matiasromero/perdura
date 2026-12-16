import type { Metadata } from "next";
import Link from "next/link";
import { fontVariables } from "@/fonts";
import "./globals.css";
import styles from "./global-not-found.module.css";

export const metadata: Metadata = {
  title: "Página no encontrada / Page not found · Perdura",
};

export default function GlobalNotFound() {
  return (
    <html lang="es" className={fontVariables}>
      <body>
        <main className={styles.main}>
          <section>
            <h1>Esta página no existe</h1>
            <p>La dirección puede haber cambiado o tener un error.</p>
            <Link href="/es/">Ir al inicio en español</Link>
          </section>
          <section lang="en">
            <h2>This page does not exist</h2>
            <p>The address may have changed or contain a mistake.</p>
            <Link href="/en/">Go to the English home page</Link>
          </section>
        </main>
      </body>
    </html>
  );
}
