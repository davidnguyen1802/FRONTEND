export interface HostStatisticsDTO {
  hostId: number;
  fullName: string;
  email: string;
  phone: string;
  joinedDate: string;
  propertiesCount: number;
  totalBookings: number;
  totalRevenue: number;
  status: string;
}

export interface HostStatisticsParams {
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: string;
  status?: string;
}

export interface HostStatisticsResponse {
  content: HostStatisticsDTO[];
  pageable: {
    pageNumber: number;
    pageSize: number;
    sort: {
      empty: boolean;
      sorted: boolean;
      unsorted: boolean;
    };
    offset: number;
    paged: boolean;
    unpaged: boolean;
  };
  last: boolean;
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  sort: {
    empty: boolean;
    sorted: boolean;
    unsorted: boolean;
  };
  first: boolean;
  numberOfElements: number;
  empty: boolean;
}
