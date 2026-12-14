four51.app.controller('CheckOutViewCtrl', ['$scope', '$routeParams', '$location', '$filter', '$rootScope', '$451', 'User', 'Order', 'OrderConfig', 'FavoriteOrder', 'AddressList', 'GoogleAnalytics',
function ($scope, $routeParams, $location, $filter, $rootScope, $451, User, Order, OrderConfig, FavoriteOrder, AddressList, GoogleAnalytics) {
	$scope.errorSection = 'open';

	$scope.isEditforApproval = $routeParams.id != null && $scope.user.Permissions.contains('EditApprovalOrder');
	if ($scope.isEditforApproval) {
		Order.get($routeParams.id, function(order) {
			$scope.currentOrder = order;
		});
	}

	if (!$scope.currentOrder) {
        $location.path('catalog');
    }

	$scope.hasOrderConfig = OrderConfig.hasConfig($scope.currentOrder, $scope.user);
	$scope.checkOutSection = $scope.hasOrderConfig ? 'order' : 'shipping';

	if($scope.user.Type !== 'TempCustomer' && $scope.user.CustomFields.length > 0){
        angular.forEach($scope.user.CustomFields, function(field){
            if(field.Name === "ccsubmitdisabled" && field.Value === "true"){
                $scope.ccsubmitdisabled = true;
            }
        });
    }

    function setSubmitCount(reset){
    	var _submitCount = '451Cache.SubmitCount';
		var submitCount = store.get(_submitCount);
		if (reset){
			submitCount = 0;
		}
		else{
			if (!submitCount) {
				submitCount = 1;
			}
			else{
				submitCount++
			}
		}
        store.set(_submitCount, submitCount);

    };

    function submitOrder() {
	    $scope.displayLoadingIndicator = true;
		$scope.submitClicked = true;
	    $scope.errorMessage = null;
	    var _submitCount = '451Cache.SubmitCount';
        var submitCount = store.get(_submitCount);
        if(!$scope.ccsubmitdisabled && submitCount >= 3){
        	angular.forEach($scope.user.CustomFields, function(field){
	            if(field.Name == "ccsubmitdisabled"){
	                field.Value = "true";
	            }
	        });
	        User.save($scope.user, function(u){
	            $scope.user = u;
	            $scope.ccsubmitdisabled = true;
		        $scope.errorMessage = null;
		        $scope.displayLoadingIndicator = false;
		        $scope.shippingUpdatingIndicator = false;
		        $scope.shippingFetchIndicator = false;
	        });
        }
        else if($scope.ccsubmitdisabled){
	        $scope.errorMessage = null;
	        $scope.displayLoadingIndicator = false;
	        $scope.shippingUpdatingIndicator = false;
	        $scope.shippingFetchIndicator = false;
        }
        else{
        	Order.submit($scope.currentOrder,
		        function(data) {
					if ($scope.user.Company.GoogleAnalyticsCode) {
						GoogleAnalytics.ecommerce(data, $scope.user);
					}
					$scope.user.CurrentOrderID = null;
					User.save($scope.user, function(data) {
				        $scope.user = data;
				        setSubmitCount(true);
		                $scope.displayLoadingIndicator = false;
			        });
			        $scope.currentOrder = null;
			        $location.path('/order/new/' + data.ID);
		        },
		        function(ex) {
		        	setSubmitCount(false);
					$scope.submitClicked = false;
			        $scope.errorMessage = ex.Message;
			        $scope.displayLoadingIndicator = false;
			        $scope.shippingUpdatingIndicator = false;
			        $scope.shippingFetchIndicator = false;
		        }
	        );
        }
    };

	$scope.$watch('currentOrder.CostCenter', function() {
		OrderConfig.address($scope.currentOrder, $scope.user);
	});

	$scope.$watch('currentOrder.LineItems',function(item){
		if(!item)return;
		if($scope.user.ShipMethod && $scope.user.ShipMethod.DefaultShipperAccountNumber){
			angular.forEach($scope.currentOrder.LineItems, function(li){
				li.ShipAccount = $scope.user.ShipMethod.DefaultShipperAccountNumber;
			});
		}
	});

	$scope.$watch('currentOrder.LineItems[0].ShipAccount',function(val){
		if(!val)return;
		if(!$scope.currentOrder.IsMultipleShip()){
			angular.forEach($scope.currentOrder.LineItems, function(li){
				li.ShipAccount = val;
			});
		}
	});

    function saveChanges(callback) {
	    $scope.displayLoadingIndicator = true;
	    $scope.errorMessage = null;
	    $scope.actionMessage = null;
	    var auto = $scope.currentOrder.autoID;
	    Order.save($scope.currentOrder,
	        function(data) {
		        $scope.currentOrder = data;
		        if (auto) {
			        $scope.currentOrder.autoID = true;
			        $scope.currentOrder.ExternalID = 'auto';
		        }
		        $scope.displayLoadingIndicator = false;
		        if (callback) callback($scope.currentOrder);
	            $scope.actionMessage = "Your changes have been saved";
	        },
	        function(ex) {
		        $scope.currentOrder.ExternalID = null;
		        $scope.errorMessage = ex.Message;
		        $scope.displayLoadingIndicator = false;
		        $scope.shippingUpdatingIndicator = false;
		        $scope.shippingFetchIndicator = false;
	        }
        );
    };

    $scope.continueShopping = function() {
	    if (confirm('Do you want to save changes to your order before continuing?') == true)
	        saveChanges(function() { $location.path('catalog') });
        else
		    $location.path('catalog');
    };

    $scope.cancelOrder = function() {
	    if (confirm('Are you sure you wish to cancel your order?') == true) {
		    $scope.displayLoadingIndicator = true;
	        Order.delete($scope.currentOrder,
		        function() {
		            $scope.user.CurrentOrderID = null;
		            $scope.currentOrder = null;
			        User.save($scope.user, function(data) {
				        $scope.user = data;
				        $scope.displayLoadingIndicator = false;
				        $location.path('catalog');
			        });
		        },
		        function(ex) {
			        $scope.actionMessage = ex.Message;
			        $scope.displayLoadingIndicator = false;
		        }
	        );
	    }
    };

    $scope.saveChanges = function() {
        saveChanges();
    };

    $scope.submitOrder = function() {
       submitOrder();
    };

    $scope.saveFavorite = function() {
        FavoriteOrder.save($scope.currentOrder);
    };

	$scope.cancelEdit = function() {
		$location.path('order');
	};
	$scope.items = [{name: 'Ground' },{ name: 'Rush' }]
}]);
