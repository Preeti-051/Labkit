import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={title:"LabKit — The Instrument Index",description:"Laboratory equipment lending application."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
