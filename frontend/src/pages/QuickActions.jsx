import React from 'react';
import Layout from '../components/layout/Layout';
import QuickActionsPanel from '../components/optimizer/QuickActionsPanel';

const QuickActions = () => {
  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
        <QuickActionsPanel />
      </div>
    </Layout>
  );
};

export default QuickActions;