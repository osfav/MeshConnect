import { describe, it, expect, beforeEach } from "vitest";

interface ContractState {
  admin: string;
  paused: boolean;
  totalSupply: bigint;
  balances: Map<string, bigint>;
  stakedBalances: Map<string, bigint>;
  rewardCycles: Map<string, bigint>;
  rewardCycleStart: bigint;
  totalRewardsDistributed: bigint;
  MAX_SUPPLY: bigint;
  REWARD_CYCLE_BLOCKS: bigint;

  isAdmin(caller: string): boolean;
  setPaused(caller: string, pause: boolean): { value: boolean } | { error: number };
  mint(caller: string, recipient: string, amount: bigint): { value: boolean } | { error: number };
  transfer(caller: string, recipient: string, amount: bigint): { value: boolean } | { error: number };
  stake(caller: string, amount: bigint): { value: boolean } | { error: number };
  unstake(caller: string, amount: bigint): { value: boolean } | { error: number };
  claimRewards(caller: string, blockHeight: bigint): { value: bigint } | { error: number };
  startRewardCycle(caller: string, blockHeight: bigint): { value: boolean } | { error: number };
}

let blockHeight: number = 1000;

const mockContract: ContractState = {
  admin: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
  paused: false,
  totalSupply: 0n,
  balances: new Map(),
  stakedBalances: new Map(),
  rewardCycles: new Map(),
  rewardCycleStart: 0n,
  totalRewardsDistributed: 0n,
  MAX_SUPPLY: 1_000_000_000n,
  REWARD_CYCLE_BLOCKS: 1440n,

  isAdmin(caller: string) {
    return caller === this.admin;
  },

  setPaused(caller: string, pause: boolean) {
    if (!this.isAdmin(caller)) return { error: 100 };
    this.paused = pause;
    return { value: pause };
  },

  mint(caller: string, recipient: string, amount: bigint) {
    if (!this.isAdmin(caller)) return { error: 100 };
    if (recipient === "SP000000000000000000002Q6VF78") return { error: 105 };
    if (amount <= 0n || amount > this.MAX_SUPPLY) return { error: 106 };
    if (this.totalSupply + amount > this.MAX_SUPPLY) return { error: 103 };
    this.balances.set(recipient, (this.balances.get(recipient) || 0n) + amount);
    this.totalSupply += amount;
    return { value: true };
  },

  transfer(caller: string, recipient: string, amount: bigint) {
    if (this.paused) return { error: 104 };
    if (recipient === "SP000000000000000000002Q6VF78") return { error: 105 };
    if (amount <= 0n) return { error: 106 };
    const bal = this.balances.get(caller) || 0n;
    if (bal < amount) return { error: 101 };
    this.balances.set(caller, bal - amount);
    this.balances.set(recipient, (this.balances.get(recipient) || 0n) + amount);
    return { value: true };
  },

  stake(caller: string, amount: bigint) {
    if (this.paused) return { error: 104 };
    if (amount <= 0n) return { error: 106 };
    const bal = this.balances.get(caller) || 0n;
    if (bal < amount) return { error: 101 };
    this.balances.set(caller, bal - amount);
    this.stakedBalances.set(caller, (this.stakedBalances.get(caller) || 0n) + amount);
    return { value: true };
  },

  unstake(caller: string, amount: bigint) {
    if (this.paused) return { error: 104 };
    if (amount <= 0n) return { error: 106 };
    const stakeBal = this.stakedBalances.get(caller) || 0n;
    if (stakeBal < amount) return { error: 102 };
    this.stakedBalances.set(caller, stakeBal - amount);
    this.balances.set(caller, (this.balances.get(caller) || 0n) + amount);
    return { value: true };
  },

  claimRewards(caller: string, blockHeight: bigint) {
    if (this.paused) return { error: 104 };
    if (blockHeight < this.rewardCycleStart + this.REWARD_CYCLE_BLOCKS) return { error: 107 };
    const stakedAmount = this.stakedBalances.get(caller) || 0n;
    if (stakedAmount <= 0n) return { error: 108 };
    const rewardAmount = (stakedAmount * 10n) / 100n;
    this.balances.set(caller, (this.balances.get(caller) || 0n) + rewardAmount);
    this.rewardCycles.set(caller, blockHeight);
    this.totalRewardsDistributed += rewardAmount;
    return { value: rewardAmount };
  },

  startRewardCycle(caller: string, blockHeight: bigint) {
    if (!this.isAdmin(caller)) return { error: 100 };
    this.rewardCycleStart = blockHeight;
    return { value: true };
  },
};

describe("MeshConnect Bandwidth Token", () => {
  beforeEach(() => {
    mockContract.admin = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM";
    mockContract.paused = false;
    mockContract.totalSupply = 0n;
    mockContract.balances = new Map();
    mockContract.stakedBalances = new Map();
    mockContract.rewardCycles = new Map();
    mockContract.rewardCycleStart = 0n;
    mockContract.totalRewardsDistributed = 0n;
    blockHeight = 1000;
  });

  it("should mint tokens when called by admin", () => {
    const result = mockContract.mint(mockContract.admin, "ST2CY5...", 1000n);
    expect(result).toEqual({ value: true });
    expect(mockContract.balances.get("ST2CY5...")).toBe(1000n);
    expect(mockContract.totalSupply).toBe(1000n);
  });

  it("should prevent minting over max supply", () => {
    const result = mockContract.mint(mockContract.admin, "ST2CY5...", 2_000_000_000n);
    expect(result).toEqual({ error: 106 });
  });

  it("should prevent minting by non-admin", () => {
    const result = mockContract.mint("ST2CY5...", "ST3NB...", 1000n);
    expect(result).toEqual({ error: 100 });
  });

  it("should transfer tokens", () => {
    mockContract.mint(mockContract.admin, "ST2CY5...", 500n);
    const result = mockContract.transfer("ST2CY5...", "ST3NB...", 200n);
    expect(result).toEqual({ value: true });
    expect(mockContract.balances.get("ST2CY5...")).toBe(300n);
    expect(mockContract.balances.get("ST3NB...")).toBe(200n);
  });

  it("should prevent transfers when paused", () => {
    mockContract.setPaused(mockContract.admin, true);
    const result = mockContract.transfer("ST2CY5...", "ST3NB...", 10n);
    expect(result).toEqual({ error: 104 });
  });

  it("should stake tokens", () => {
    mockContract.mint(mockContract.admin, "ST2CY5...", 500n);
    const result = mockContract.stake("ST2CY5...", 200n);
    expect(result).toEqual({ value: true });
    expect(mockContract.balances.get("ST2CY5...")).toBe(300n);
    expect(mockContract.stakedBalances.get("ST2CY5...")).toBe(200n);
  });

  it("should unstake tokens", () => {
    mockContract.mint(mockContract.admin, "ST2CY5...", 500n);
    mockContract.stake("ST2CY5...", 200n);
    const result = mockContract.unstake("ST2CY5...", 100n);
    expect(result).toEqual({ value: true });
    expect(mockContract.stakedBalances.get("ST2CY5...")).toBe(100n);
    expect(mockContract.balances.get("ST2CY5...")).toBe(400n);
  });

  it("should claim rewards after cycle", () => {
    mockContract.mint(mockContract.admin, "ST2CY5...", 1000n);
    mockContract.stake("ST2CY5...", 500n);
    mockContract.startRewardCycle(mockContract.admin, BigInt(blockHeight));
    blockHeight += 1500; // Advance past reward cycle
    const result = mockContract.claimRewards("ST2CY5...", BigInt(blockHeight));
    expect(result).toEqual({ value: 50n });
    expect(mockContract.balances.get("ST2CY5...")).toBe(550n);
    expect(mockContract.totalRewardsDistributed).toBe(50n);
  });

  it("should prevent reward claim before cycle ends", () => {
    mockContract.mint(mockContract.admin, "ST2CY5...", 1000n);
    mockContract.stake("ST2CY5...", 500n);
    mockContract.startRewardCycle(mockContract.admin, BigInt(blockHeight));
    blockHeight += 1000; // Not enough blocks
    const result = mockContract.claimRewards("ST2CY5...", BigInt(blockHeight));
    expect(result).toEqual({ error: 107 });
  });

  it("should prevent reward claim with no stake", () => {
    mockContract.startRewardCycle(mockContract.admin, BigInt(blockHeight));
    blockHeight += 1500; // Advance past reward cycle
    const result = mockContract.claimRewards("ST2CY5...", BigInt(blockHeight));
    expect(result).toEqual({ error: 108 });
  });
});