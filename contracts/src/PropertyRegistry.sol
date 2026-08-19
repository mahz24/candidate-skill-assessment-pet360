// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title PropertyRegistry
 * @notice Registry to manage real estate properties on-chain
 */
contract PropertyRegistry {
    struct Property {
        uint256 id;
        string propertyAddress;
        address owner;
        uint256 price;
        bool exists;
    }

    uint256 private _nextPropertyId = 1;
    mapping(uint256 => Property) private _properties;

    // Events
    event PropertyRegistered(
        uint256 indexed propertyId,
        string propertyAddress,
        address indexed owner,
        uint256 price
    );

    event OwnershipTransferred(
        uint256 indexed propertyId,
        address indexed previousOwner,
        address indexed newOwner
    );

    // Custom Errors for gas optimization
    error PropertyDoesNotExist(uint256 propertyId);
    error NotPropertyOwner(uint256 propertyId, address caller);
    error InvalidNewOwnerAddress();

    modifier onlyPropertyOwner(uint256 _propertyId) {
        if (!_properties[_propertyId].exists) {
            revert PropertyDoesNotExist(_propertyId);
        }
        if (_properties[_propertyId].owner != msg.sender) {
            revert NotPropertyOwner(_propertyId, msg.sender);
        }
        _;
    }

    /**
     * @notice Register a new property on-chain
     * @param _address The physical or legal address of the property
     * @param _price The price of the property
     */
    function registerProperty(string memory _address, uint256 _price) external returns (uint256) {
        uint256 propertyId = _nextPropertyId++;

        _properties[propertyId] = Property({
            id: propertyId,
            propertyAddress: _address,
            owner: msg.sender,
            price: _price,
            exists: true
        });

        emit PropertyRegistered(propertyId, _address, msg.sender, _price);
        return propertyId;
    }

    /**
     * @notice Transfer property ownership to a new address
     * @param _propertyId The ID of the property to transfer
     * @param _newOwner The address of the new owner
     */
    function transferOwnership(uint256 _propertyId, address _newOwner)
        external
        onlyPropertyOwner(_propertyId)
    {
        if (_newOwner == address(0)) {
            revert InvalidNewOwnerAddress();
        }

        address previousOwner = _properties[_propertyId].owner;
        _properties[_propertyId].owner = _newOwner;

        emit OwnershipTransferred(_propertyId, previousOwner, _newOwner);
    }

    /**
     * @notice View details of a specific property
     * @param _propertyId The ID of the property
     */
    function getProperty(uint256 _propertyId) external view returns (Property memory) {
        if (!_properties[_propertyId].exists) {
            revert PropertyDoesNotExist(_propertyId);
        }
        return _properties[_propertyId];
    }
}