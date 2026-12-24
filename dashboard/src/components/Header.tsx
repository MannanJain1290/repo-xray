
import {
  ScanLine,
  ShieldCheck,
} from "lucide-react";

interface Props {
  repositoryName: string;
}

export function Header({
  repositoryName,
}: Props) {
  return (
    <header className="header">
      <div className="brand">
        <ScanLine size={32} />

        <div>
          <h1>REPO X-RAY</h1>
          <p>Repository Intelligence</p>
        </div>
      </div>

      <div className="repository-name">
        {repositoryName}
      </div>

      <div className="local-status">
        <ShieldCheck size={16} />
        Local session
      </div>
    </header>
  );
}
