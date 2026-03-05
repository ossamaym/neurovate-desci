// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title NeuroVateToken (NVT)
 * @notice Governance token for the NeuroVate DeSci platform.
 *         Token holders can vote on research funding proposals.
 */
contract NeuroVateToken is ERC20, ERC20Permit, ERC20Votes, Ownable {
    uint256 public constant MAX_SUPPLY = 100_000_000 * 10 ** 18; // 100 million NVT

    event TokensMinted(address indexed to, uint256 amount);

    constructor(address initialOwner)
        ERC20("NeuroVate Token", "NVT")
        ERC20Permit("NeuroVate Token")
        Ownable(initialOwner)
    {
        // Mint 10% to initial owner (treasury/team)
        _mint(initialOwner, 10_000_000 * 10 ** 18);
    }

    /**
     * @notice Mint tokens for distribution (community, researchers, etc.)
     * @param to Recipient address
     * @param amount Amount to mint (in wei)
     */
    function mint(address to, uint256 amount) external onlyOwner {
        require(totalSupply() + amount <= MAX_SUPPLY, "NVT: exceeds max supply");
        _mint(to, amount);
        emit TokensMinted(to, amount);
    }

    // Required overrides for ERC20Votes
    function _update(address from, address to, uint256 value)
        internal
        override(ERC20, ERC20Votes)
    {
        super._update(from, to, value);
    }

    function nonces(address owner)
        public
        view
        override(ERC20Permit, Nonces)
        returns (uint256)
    {
        return super.nonces(owner);
    }
}
