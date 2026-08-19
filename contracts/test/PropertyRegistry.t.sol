// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Test.sol";
import "../src/PropertyRegistry.sol";

contract PropertyRegistryTest is Test {
    PropertyRegistry public registry;

    address public alice = address(0x1);
    address public bob = address(0x2);

    // Declaration of events to test event emission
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

    function setUp() public {
        registry = new PropertyRegistry();
    }

    function test_RegisterProperty() public {
        vm.expectEmit(true, true, false, true);
        emit PropertyRegistered(1, "Av. Paulista 1000, SP", alice, 500000);

        vm.prank(alice);
        uint256 propertyId = registry.registerProperty("Av. Paulista 1000, SP", 500000);

        PropertyRegistry.Property memory prop = registry.getProperty(propertyId);

        assertEq(prop.id, 1);
        assertEq(prop.propertyAddress, "Av. Paulista 1000, SP");
        assertEq(prop.owner, alice);
        assertEq(prop.price, 500000);
        assertTrue(prop.exists);
    }

    function test_TransferOwnership() public {
        vm.prank(alice);
        uint256 propertyId = registry.registerProperty("Av. Paulista 1000, SP", 500000);

        vm.expectEmit(true, true, true, false);
        emit OwnershipTransferred(propertyId, alice, bob);

        vm.prank(alice);
        registry.transferOwnership(propertyId, bob);

        PropertyRegistry.Property memory prop = registry.getProperty(propertyId);
        assertEq(prop.owner, bob);
    }

    function test_RevertWhen_GetNonExistentProperty() public {
        vm.expectRevert(
            abi.encodeWithSelector(PropertyRegistry.PropertyDoesNotExist.selector, 999)
        );
        registry.getProperty(999);
    }

    function test_RevertWhen_TransferNonExistentProperty() public {
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(PropertyRegistry.PropertyDoesNotExist.selector, 999)
        );
        registry.transferOwnership(999, bob);
    }

    function test_RevertWhen_NonOwnerTransfers() public {
        vm.prank(alice);
        uint256 propertyId = registry.registerProperty("Av. Paulista 1000, SP", 500000);

        vm.prank(bob);
        vm.expectRevert(
            abi.encodeWithSelector(PropertyRegistry.NotPropertyOwner.selector, propertyId, bob)
        );
        registry.transferOwnership(propertyId, bob);
    }

    function test_RevertWhen_TransferToZeroAddress() public {
        vm.prank(alice);
        uint256 propertyId = registry.registerProperty("Av. Paulista 1000, SP", 500000);

        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(PropertyRegistry.InvalidNewOwnerAddress.selector)
        );
        registry.transferOwnership(propertyId, address(0));
    }
}