import React, { useState } from 'react';
import { PillSearchBar } from '@/components/common/PillSearchBar';
import { COMPANY_LOCATIONS as LOCATIONS } from '@/constants/jobFilters';

export const CompanySearchBar = ({
  onSearch,
  initialSearch = '',
  initialLocation = 'all',
}) => {
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedLocation, setSelectedLocation] = useState(initialLocation);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch?.({ search: searchTerm, location: selectedLocation });
  };

  return (
    <PillSearchBar
      keyword={searchTerm}
      onKeywordChange={setSearchTerm}
      placeholder="Tìm kiếm công ty theo tên, lĩnh vực..."
      location={selectedLocation}
      onLocationChange={setSelectedLocation}
      locationOptions={LOCATIONS}
      submitLabel="Tìm công ty"
      onSubmit={handleSubmit}
    />
  );
};

export default CompanySearchBar;
