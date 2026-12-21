import "./globals.css";
import "./modern.css";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Nexo · Pagos familiares", description: "Registro mensual de pagos del plan familiar." };
export default function Layout({children}:{children:React.ReactNode}) { return <html lang="es"><body>{children}</body></html> }
