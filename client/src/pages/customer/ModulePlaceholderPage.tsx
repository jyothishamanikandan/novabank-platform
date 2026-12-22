import { FiArrowLeft, FiLayers } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { Button, Card, EmptyState, StatusBadge } from '../../components/common';
import { AppShell } from '../../components/layout/AppShell';

export interface ModulePlaceholderProps {
  title: string;
  phase: string;
  description: string;
}

export function ModulePlaceholderPage({ title, phase, description }: ModulePlaceholderProps) {
  return (
    <AppShell pageTitle={title}>
      <Card>
        <div className="mb-2 text-center">
          <StatusBadge label={phase} tone="gold" dot />
        </div>
        <EmptyState
          icon={<FiLayers size={24} />}
          title={`${title} module ready for wiring`}
          description={description}
          action={
            <Link to="/dashboard" className="text-decoration-none">
              <Button variant="navy" leftIcon={<FiArrowLeft size={16} />}>
                Back to Dashboard
              </Button>
            </Link>
          }
        />
      </Card>
    </AppShell>
  );
}
