import "./globals.css";

export const metadata = {
  title: "Business Reporting System",
  description: "Sales, inventory and reporting for your business.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
