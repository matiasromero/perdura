import { defineSearchAttributeKey } from '@temporalio/common';

export const branch = defineSearchAttributeKey('Branch', 'KEYWORD');
export const customerId = defineSearchAttributeKey('CustomerId', 'KEYWORD');
export const stage = defineSearchAttributeKey('Stage', 'KEYWORD');
export const stageSince = defineSearchAttributeKey('StageSince', 'DATETIME');
