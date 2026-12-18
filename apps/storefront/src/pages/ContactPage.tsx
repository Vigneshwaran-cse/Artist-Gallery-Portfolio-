import React from 'react';
import { BotanicalDivider } from '@atelier/shared-ui';
import { ContactFormSection } from '../components/ContactFormSection';
import { useStudioCopy } from '../hooks/useStudioQueries';

export const ContactPage: React.FC = () => {
  const { data: studioCopy } = useStudioCopy();

  return (
    <div className="bg-[#EFE1D0]/35 py-12 sm:py-20">
      <div className="studio-container">
        <div className="mb-12 text-center space-y-3">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A85F48]">
            Get in Touch
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#3A281F]">
            Contact Atelier Noire
          </h1>
          <BotanicalDivider className="pt-2" />
        </div>

        <ContactFormSection
          heading={studioCopy?.contact_heading ?? 'Found something you love?'}
          subheading={
            studioCopy?.contact_subheading ??
            'Every artwork has a story. Maybe one of them is meant to be yours.'
          }
        />
      </div>
    </div>
  );
};
