// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title MarketEscrow
 * @dev Escrow contract for Seize prediction markets
 * Holds bet funds and distributes winnings after resolution
 */
contract MarketEscrow {
    address public owner;
    address public appWallet;
    address public resolverWallet;

    uint256 public constant APP_FEE_PERCENT = 1;
    uint256 public constant RESOLVER_FEE_PERCENT = 1;
    uint256 public constant TOTAL_FEE_PERCENT = APP_FEE_PERCENT + RESOLVER_FEE_PERCENT;

    struct MarketPool {
        uint256 favorTotal;
        uint256 againstTotal;
        bool resolved;
        bool winningOutcome; // true = FAVOR, false = AGAINST
        mapping(address => uint256) favorBets;
        mapping(address => uint256) againstBets;
        mapping(address => bool) hasClaimed;
    }

    mapping(bytes32 => MarketPool) public markets;

    event BetPlaced(
        bytes32 indexed marketId,
        address indexed bettor,
        bool outcome,
        uint256 amount,
        uint256 timestamp
    );

    event MarketResolved(
        bytes32 indexed marketId,
        bool winningOutcome,
        uint256 timestamp
    );

    event RewardsClaimed(
        bytes32 indexed marketId,
        address indexed winner,
        uint256 amount,
        uint256 timestamp
    );

    event FeesCollected(
        bytes32 indexed marketId,
        uint256 appFee,
        uint256 resolverFee,
        uint256 timestamp
    );

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    constructor(address _appWallet, address _resolverWallet) {
        owner = msg.sender;
        appWallet = _appWallet;
        resolverWallet = _resolverWallet;
    }

    /**
     * @dev Place a bet on a market
     * @param marketId Unique identifier for the market
     * @param outcome true for FAVOR, false for AGAINST
     */
    function placeBet(bytes32 marketId, bool outcome) external payable {
        require(msg.value > 0, "Bet amount must be greater than 0");
        require(!markets[marketId].resolved, "Market already resolved");

        MarketPool storage market = markets[marketId];

        if (outcome) {
            market.favorTotal += msg.value;
            market.favorBets[msg.sender] += msg.value;
        } else {
            market.againstTotal += msg.value;
            market.againstBets[msg.sender] += msg.value;
        }

        emit BetPlaced(marketId, msg.sender, outcome, msg.value, block.timestamp);
    }

    /**
     * @dev Resolve a market (only owner/resolver)
     * @param marketId Market to resolve
     * @param winningOutcome true if FAVOR wins, false if AGAINST wins
     */
    function resolveMarket(bytes32 marketId, bool winningOutcome) external onlyOwner {
        MarketPool storage market = markets[marketId];
        require(!market.resolved, "Market already resolved");
        require(market.favorTotal > 0 || market.againstTotal > 0, "No bets placed");

        market.resolved = true;
        market.winningOutcome = winningOutcome;

        // Calculate and transfer fees
        uint256 totalPool = market.favorTotal + market.againstTotal;
        uint256 appFee = (totalPool * APP_FEE_PERCENT) / 100;
        uint256 resolverFee = (totalPool * RESOLVER_FEE_PERCENT) / 100;

        if (appFee > 0) {
            payable(appWallet).transfer(appFee);
        }
        if (resolverFee > 0) {
            payable(resolverWallet).transfer(resolverFee);
        }

        emit MarketResolved(marketId, winningOutcome, block.timestamp);
        emit FeesCollected(marketId, appFee, resolverFee, block.timestamp);
    }

    /**
     * @dev Claim winnings after market resolution
     * @param marketId Market to claim from
     */
    function claimRewards(bytes32 marketId) external {
        MarketPool storage market = markets[marketId];
        require(market.resolved, "Market not resolved yet");
        require(!market.hasClaimed[msg.sender], "Already claimed");

        uint256 userBet;
        uint256 winningTotal;

        if (market.winningOutcome) {
            // FAVOR won
            userBet = market.favorBets[msg.sender];
            winningTotal = market.favorTotal;
        } else {
            // AGAINST won
            userBet = market.againstBets[msg.sender];
            winningTotal = market.againstTotal;
        }

        require(userBet > 0, "No winning bet found");
        require(winningTotal > 0, "No winning bets");

        // Calculate payout
        uint256 totalPool = market.favorTotal + market.againstTotal;
        uint256 totalFees = (totalPool * TOTAL_FEE_PERCENT) / 100;
        uint256 winnerPool = totalPool - totalFees;
        uint256 payout = (winnerPool * userBet) / winningTotal;

        market.hasClaimed[msg.sender] = true;

        payable(msg.sender).transfer(payout);

        emit RewardsClaimed(marketId, msg.sender, payout, block.timestamp);
    }

    /**
     * @dev Get user's bet amount for a market
     */
    function getUserBet(bytes32 marketId, address user, bool outcome) external view returns (uint256) {
        if (outcome) {
            return markets[marketId].favorBets[user];
        } else {
            return markets[marketId].againstBets[user];
        }
    }

    /**
     * @dev Check if user has claimed rewards
     */
    function hasClaimed(bytes32 marketId, address user) external view returns (bool) {
        return markets[marketId].hasClaimed[user];
    }

    /**
     * @dev Get market totals
     */
    function getMarketTotals(bytes32 marketId) external view returns (
        uint256 favorTotal,
        uint256 againstTotal,
        bool resolved,
        bool winningOutcome
    ) {
        MarketPool storage market = markets[marketId];
        return (
            market.favorTotal,
            market.againstTotal,
            market.resolved,
            market.winningOutcome
        );
    }

    /**
     * @dev Update app wallet (only owner)
     */
    function updateAppWallet(address _appWallet) external onlyOwner {
        appWallet = _appWallet;
    }

    /**
     * @dev Update resolver wallet (only owner)
     */
    function updateResolverWallet(address _resolverWallet) external onlyOwner {
        resolverWallet = _resolverWallet;
    }

    /**
     * @dev Get contract balance
     */
    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }
}
