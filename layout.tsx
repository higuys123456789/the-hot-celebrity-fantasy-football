import type { Metadata } from 'next';
import './style.css';
export const metadata: Metadata = { title: 'The Hot Celebrity Fantasy Football', description: 'A mobile-friendly celebrity fantasy league. Draft seven celebrities, vote, and crown the winner.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
