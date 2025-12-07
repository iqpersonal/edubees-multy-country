import { User } from './user';

export interface Tutor extends User {
    bio: string;
    subjects: string[];
    hourlyRate: number;
    currency: string;
    rating: number;
    availability: AvailabilitySlot[];
}

export interface AvailabilitySlot {
    id: string;
    day: string;
    startTime: string;
    endTime: string;
    isBooked: boolean;
    bookedBy?: string;
}
